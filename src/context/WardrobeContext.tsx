import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import {
  onAuthStateChanged,
  signInWithPopup,
  signOut as firebaseSignOut,
  deleteUser,
  type User,
} from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import {
  CATALOG_BASELINE,
  SEED_CALENDAR,
  SEED_GARMENTS,
  SEED_PROFILE,
  SEED_TRIP,
  SEED_WEAR_LOGS,
} from '../data/seed';
import {
  auth,
  db,
  googleProvider,
  handleFirestoreError,
  OperationType,
  testFirestoreConnection,
} from '../lib/firebase';
import type {
  CalendarEntry,
  CareStatus,
  Garment,
  PageRoute,
  TripItineraryDay,
  TripPlan,
  UserProfile,
  WearLog,
} from '../types/wardrobe';

const VALID_ID_RE = /^[a-zA-Z0-9_\-]+$/;

function makeSafeId(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 10);
  const ts = Date.now().toString(36);
  const raw = `${prefix}-${ts}-${rand}`.replace(/[^a-zA-Z0-9_\-]/g, '-');
  return VALID_ID_RE.test(raw) ? raw.slice(0, 120) : `${prefix}-${ts}`;
}

function clampStr(val: string | undefined, max: number): string {
  return (val ?? '').trim().slice(0, max);
}

function clampUrl(val: string | undefined): string {
  const s = (val ?? '').trim();
  if (s.startsWith('data:')) {
    // Firestore docs have strict 1MB cap and blueprint maxLength=600; fall back to empty for oversized data URLs
    return s.length <= 600 ? s : '';
  }
  return s.slice(0, 600);
}

const LS_KEY = 'wardrobe_ai_state_v1';

interface LocalSnapshot {
  garments: Garment[];
  wearLogs: WearLog[];
  calendarEntries: CalendarEntry[];
  trip: TripPlan;
  profile: UserProfile;
}

function loadLocalSnapshot(): LocalSnapshot {
  try {
    const raw = localStorage.getItem(LS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<LocalSnapshot>;
      if (parsed.garments && parsed.wearLogs && parsed.calendarEntries && parsed.trip && parsed.profile) {
        return parsed as LocalSnapshot;
      }
    }
  } catch {
    // Ignore storage errors
  }
  return {
    garments: SEED_GARMENTS,
    wearLogs: SEED_WEAR_LOGS,
    calendarEntries: SEED_CALENDAR,
    trip: SEED_TRIP,
    profile: SEED_PROFILE,
  };
}

interface WardrobeContextValue {
  route: PageRoute;
  navigate: (next: PageRoute) => void;
  theme: 'light' | 'dark';
  toggleTheme: () => void;
  authReady: boolean;
  user: User | null;
  isAuthenticated: boolean;
  syncingCloud: boolean;
  cloudEmpty: boolean;
  cloudError: string | null;
  clearCloudError: () => void;
  signInWithGoogle: () => Promise<void>;
  signOutUser: () => Promise<void>;
  deleteUserAccount: () => Promise<void>;
  seedStarterWardrobeToCloud: () => Promise<void>;
  profile: UserProfile;
  garments: Garment[];
  wearLogs: WearLog[];
  calendarEntries: CalendarEntry[];
  trip: TripPlan;
  totalCatalogPieces: number;
  addGarment: (data: Omit<Garment, 'id' | 'ownerId' | 'wears' | 'status' | 'isPacked' | 'plannedCount' | 'lastWorn'> & { careNote?: string; localPreviewUrl?: string }) => Promise<Garment>;
  updateGarmentStatus: (id: string, status: CareStatus, careNote?: string) => Promise<void>;
  deleteGarment: (id: string) => Promise<void>;
  logOutfitWear: (garmentIds: string[], title: string, source?: string, dateLabel?: string) => Promise<void>;
  scheduleOutfit: (dayNumber: number, dayLabel: string, occasion: string, garmentIds: string[]) => Promise<void>;
  removeCalendarEntry: (entryId: string) => Promise<void>;
  toggleGarmentPacked: (id: string) => Promise<void>;
  updateTripPlan: (updates: { destination?: string; duration?: string; forecast?: string; weightKg?: number; itinerary?: TripItineraryDay[]; packedIds?: string[] }) => Promise<void>;
  saveProfile: (updates: Partial<Pick<UserProfile, 'displayName' | 'city' | 'favouritePalette' | 'preferredAesthetics' | 'visionAutoTag' | 'duplicateDetection' | 'privateVault' | 'avatarUrl'>>) => Promise<void>;
  focusGarmentId: string | null;
  setFocusGarmentId: (id: string | null) => void;
}

const WardrobeContext = createContext<WardrobeContextValue | null>(null);

export function WardrobeProvider({ children }: { children: ReactNode }) {
  const [route, setRoute] = useState<PageRoute>('home');
  const [theme, setTheme] = useState<'light' | 'dark'>(() => {
    try {
      return localStorage.getItem('wardrobe_theme') === 'dark' ? 'dark' : 'light';
    } catch {
      return 'light';
    }
  });

  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [syncingCloud, setSyncingCloud] = useState(false);
  const [cloudEmpty, setCloudEmpty] = useState(false);
  const [cloudError, setCloudError] = useState<string | null>(null);
  const [focusGarmentId, setFocusGarmentId] = useState<string | null>(null);

  const initialLocal = useMemo(() => loadLocalSnapshot(), []);
  const [garments, setGarments] = useState<Garment[]>(initialLocal.garments);
  const [wearLogs, setWearLogs] = useState<WearLog[]>(initialLocal.wearLogs);
  const [calendarEntries, setCalendarEntries] = useState<CalendarEntry[]>(initialLocal.calendarEntries);
  const [trip, setTrip] = useState<TripPlan>(initialLocal.trip);
  const [profile, setProfile] = useState<UserProfile>(initialLocal.profile);

  // Sync dark mode class on <html>
  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    try {
      localStorage.setItem('wardrobe_theme', theme);
    } catch {
      // Ignore
    }
  }, [theme]);

  const toggleTheme = useCallback(() => {
    setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));
  }, []);

  const navigate = useCallback((next: PageRoute) => {
    setRoute(next);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  // Save local preview snapshot when not signed in
  useEffect(() => {
    if (user) return;
    try {
      localStorage.setItem(
        LS_KEY,
        JSON.stringify({ garments, wearLogs, calendarEntries, trip, profile })
      );
    } catch {
      // Ignore quota errors
    }
  }, [user, garments, wearLogs, calendarEntries, trip, profile]);

  // Test Firestore connection on boot
  useEffect(() => {
    void testFirestoreConnection();
  }, []);

  const loadCloudData = useCallback(async (currentUser: User) => {
    const uid = currentUser.uid;
    setSyncingCloud(true);
    setCloudError(null);
    try {
      const userDocRef = doc(db, 'users', uid);
      const userSnap = await getDoc(userDocRef).catch((err) => {
        handleFirestoreError(err, OperationType.GET, `users/${uid}`);
      });

      if (userSnap && userSnap.exists()) {
        const d = userSnap.data() as Omit<UserProfile, 'createdAt' | 'updatedAt'>;
        setProfile({
          ownerId: uid,
          displayName: d.displayName || currentUser.displayName || 'Wardrobe Member',
          email: d.email || currentUser.email || '',
          city: d.city || 'San Francisco, CA',
          favouritePalette: d.favouritePalette || 'Obsidian, Chalk, Navy, Camel',
          preferredAesthetics: Array.isArray(d.preferredAesthetics) ? d.preferredAesthetics : ['Minimalist', 'Tailored'],
          visionAutoTag: Boolean(d.visionAutoTag),
          duplicateDetection: Boolean(d.duplicateDetection),
          privateVault: Boolean(d.privateVault),
          avatarUrl: d.avatarUrl || currentUser.photoURL || SEED_PROFILE.avatarUrl,
        });
      } else {
        const newProfile: UserProfile = {
          ownerId: uid,
          displayName: clampStr(currentUser.displayName || 'Wardrobe Member', 80) || 'Wardrobe Member',
          email: clampStr(currentUser.email || '', 160),
          city: 'San Francisco, CA',
          favouritePalette: 'Obsidian, Chalk, Navy, Camel',
          preferredAesthetics: ['Minimalist', 'Tailored'],
          visionAutoTag: true,
          duplicateDetection: true,
          privateVault: true,
          avatarUrl: clampUrl(currentUser.photoURL || SEED_PROFILE.avatarUrl),
        };
        await setDoc(userDocRef, {
          ...newProfile,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        }).catch((err) => {
          handleFirestoreError(err, OperationType.CREATE, `users/${uid}`);
        });
        setProfile(newProfile);
      }

      const [gSnap, wSnap, cSnap, tSnap] = await Promise.all([
        getDocs(query(collection(db, 'users', uid, 'garments'), where('ownerId', '==', uid), limit(100))).catch((err) => {
          handleFirestoreError(err, OperationType.LIST, `users/${uid}/garments`);
        }),
        getDocs(query(collection(db, 'users', uid, 'wearLogs'), where('ownerId', '==', uid), limit(50))).catch((err) => {
          handleFirestoreError(err, OperationType.LIST, `users/${uid}/wearLogs`);
        }),
        getDocs(query(collection(db, 'users', uid, 'calendarEntries'), where('ownerId', '==', uid), limit(50))).catch((err) => {
          handleFirestoreError(err, OperationType.LIST, `users/${uid}/calendarEntries`);
        }),
        getDocs(query(collection(db, 'users', uid, 'trips'), where('ownerId', '==', uid), limit(10))).catch((err) => {
          handleFirestoreError(err, OperationType.LIST, `users/${uid}/trips`);
        }),
      ]);

      const fetchedGarments: Garment[] = gSnap
        ? gSnap.docs.map((d) => ({ ...(d.data() as Omit<Garment, 'id'>), id: d.id }))
        : [];
      const fetchedLogs: WearLog[] = wSnap
        ? wSnap.docs.map((d) => ({ ...(d.data() as Omit<WearLog, 'id'>), id: d.id }))
        : [];
      const fetchedCalendar: CalendarEntry[] = cSnap
        ? cSnap.docs.map((d) => ({ ...(d.data() as Omit<CalendarEntry, 'id'>), id: d.id }))
        : [];
      const fetchedTrips: TripPlan[] = tSnap
        ? tSnap.docs.map((d) => ({ ...(d.data() as Omit<TripPlan, 'id'>), id: d.id }))
        : [];

      setGarments(fetchedGarments);
      setWearLogs(fetchedLogs);
      setCalendarEntries(fetchedCalendar.sort((a, b) => a.dayNumber - b.dayNumber));
      if (fetchedTrips.length > 0) {
        setTrip(fetchedTrips[0]);
      } else {
        setTrip({ ...SEED_TRIP, ownerId: uid, itinerary: [] });
      }
      setCloudEmpty(fetchedGarments.length === 0);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to sync wardrobe data.';
      setCloudError(msg);
    } finally {
      setSyncingCloud(false);
    }
  }, []);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (firebaseUser) => {
      setUser(firebaseUser);
      setAuthReady(true);
      if (firebaseUser) {
        void loadCloudData(firebaseUser);
      } else {
        const snap = loadLocalSnapshot();
        setGarments(snap.garments);
        setWearLogs(snap.wearLogs);
        setCalendarEntries(snap.calendarEntries);
        setTrip(snap.trip);
        setProfile(snap.profile);
        setCloudEmpty(false);
      }
    });
    return unsubscribe;
  }, [loadCloudData]);

  const signInWithGoogle = useCallback(async () => {
    setCloudError(null);
    await signInWithPopup(auth, googleProvider);
    setRoute('home');
  }, []);

  const signOutUser = useCallback(async () => {
    setCloudError(null);
    await firebaseSignOut(auth);
    setRoute('signin');
  }, []);

  const deleteUserAccount = useCallback(async () => {
    if (!user) {
      localStorage.removeItem(LS_KEY);
      setGarments(SEED_GARMENTS);
      setWearLogs(SEED_WEAR_LOGS);
      setCalendarEntries(SEED_CALENDAR);
      setTrip(SEED_TRIP);
      setProfile(SEED_PROFILE);
      setRoute('signin');
      return;
    }
    const uid = user.uid;
    try {
      await deleteDoc(doc(db, 'users', uid));
      await deleteUser(user);
      setRoute('signin');
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `users/${uid}`);
    }
  }, [user]);

  const seedStarterWardrobeToCloud = useCallback(async () => {
    if (!user) return;
    const uid = user.uid;
    setSyncingCloud(true);
    setCloudError(null);
    try {
      const batch = writeBatch(db);
      for (const g of SEED_GARMENTS) {
        batch.set(doc(db, 'users', uid, 'garments', g.id), {
          ownerId: uid,
          name: g.name,
          brand: g.brand,
          category: g.category,
          subcategory: g.subcategory,
          color: g.color,
          material: g.material,
          season: g.season,
          formality: g.formality,
          price: g.price,
          wears: g.wears,
          status: g.status,
          careNote: g.careNote,
          lastWorn: g.lastWorn,
          imageUrl: g.imageUrl,
          isPacked: g.isPacked,
          plannedCount: g.plannedCount,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
      for (const log of SEED_WEAR_LOGS) {
        batch.set(doc(db, 'users', uid, 'wearLogs', log.id), {
          ownerId: uid,
          title: log.title,
          dateLabel: log.dateLabel,
          itemCount: log.itemCount,
          source: log.source,
          garmentIds: log.garmentIds.slice(0, 10),
          thumbnailUrl: log.thumbnailUrl,
          createdAt: serverTimestamp(),
        });
      }
      for (const entry of SEED_CALENDAR) {
        batch.set(doc(db, 'users', uid, 'calendarEntries', entry.id), {
          ownerId: uid,
          dayNumber: entry.dayNumber,
          dayLabel: entry.dayLabel,
          occasion: entry.occasion,
          shortLabel: entry.shortLabel,
          status: entry.status,
          summary: entry.summary,
          garmentIds: entry.garmentIds.slice(0, 8),
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
      batch.set(doc(db, 'users', uid, 'trips', SEED_TRIP.id), {
        ownerId: uid,
        destination: SEED_TRIP.destination,
        duration: SEED_TRIP.duration,
        forecast: SEED_TRIP.forecast,
        weightKg: SEED_TRIP.weightKg,
        itinerary: SEED_TRIP.itinerary.slice(0, 10),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      await batch.commit().catch((err) => {
        handleFirestoreError(err, OperationType.WRITE, `users/${uid}`);
      });
      await loadCloudData(user);
    } finally {
      setSyncingCloud(false);
    }
  }, [user, loadCloudData]);

  const addGarment = useCallback(
    async (
      data: Omit<Garment, 'id' | 'ownerId' | 'wears' | 'status' | 'isPacked' | 'plannedCount' | 'lastWorn'> & {
        careNote?: string;
        localPreviewUrl?: string;
      }
    ): Promise<Garment> => {
      const id = makeSafeId('garment');
      const ownerId = user?.uid ?? 'demo-user';
      const cleanRecord: Garment = {
        id,
        ownerId,
        name: clampStr(data.name, 100) || 'Untitled Garment',
        brand: clampStr(data.brand, 60),
        category: data.category,
        subcategory: clampStr(data.subcategory, 60),
        color: clampStr(data.color, 60),
        material: clampStr(data.material, 80),
        season: clampStr(data.season, 40) || 'All-Season',
        formality: clampStr(data.formality, 40) || 'Smart Formal',
        price: Math.max(0, Math.min(250000, Number(data.price) || 0)),
        wears: 0,
        status: 'ready',
        careNote: clampStr(data.careNote || 'Follow care label instructions.', 240),
        lastWorn: 'Never worn',
        imageUrl: data.localPreviewUrl || clampUrl(data.imageUrl),
        isPacked: false,
        plannedCount: 0,
      };

      if (user) {
        const persistedUrl = clampUrl(data.imageUrl);
        await setDoc(doc(db, 'users', user.uid, 'garments', id), {
          ownerId: user.uid,
          name: cleanRecord.name,
          brand: cleanRecord.brand,
          category: cleanRecord.category,
          subcategory: cleanRecord.subcategory,
          color: cleanRecord.color,
          material: cleanRecord.material,
          season: cleanRecord.season,
          formality: cleanRecord.formality,
          price: cleanRecord.price,
          wears: 0,
          status: 'ready',
          careNote: cleanRecord.careNote,
          lastWorn: 'Never worn',
          imageUrl: persistedUrl,
          isPacked: false,
          plannedCount: 0,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        }).catch((err) => {
          handleFirestoreError(err, OperationType.CREATE, `users/${user.uid}/garments/${id}`);
        });
        setCloudEmpty(false);
      }

      setGarments((prev) => [cleanRecord, ...prev]);
      return cleanRecord;
    },
    [user]
  );

  const updateGarmentStatus = useCallback(
    async (id: string, status: CareStatus, careNote?: string) => {
      const target = garments.find((g) => g.id === id);
      if (!target) return;
      const nextNote = clampStr(careNote ?? target.careNote, 240);

      if (user) {
        await updateDoc(doc(db, 'users', user.uid, 'garments', id), {
          status,
          careNote: nextNote,
          updatedAt: serverTimestamp(),
        }).catch((err) => {
          handleFirestoreError(err, OperationType.UPDATE, `users/${user.uid}/garments/${id}`);
        });
      }

      setGarments((prev) =>
        prev.map((g) => (g.id === id ? { ...g, status, careNote: nextNote } : g))
      );
    },
    [garments, user]
  );

  const deleteGarment = useCallback(
    async (id: string) => {
      if (user) {
        await deleteDoc(doc(db, 'users', user.uid, 'garments', id)).catch((err) => {
          handleFirestoreError(err, OperationType.DELETE, `users/${user.uid}/garments/${id}`);
        });
      }
      setGarments((prev) => prev.filter((g) => g.id !== id));
    },
    [user]
  );

  const logOutfitWear = useCallback(
    async (
      garmentIds: string[],
      title: string,
      source = 'Manual selection',
      dateLabel = 'Dec 19, 2026'
    ) => {
      const uniqueIds = Array.from(new Set(garmentIds)).slice(0, 10);
      if (uniqueIds.length === 0) return;

      const logId = makeSafeId('log');
      const ownerId = user?.uid ?? 'demo-user';
      const firstGarment = garments.find((g) => uniqueIds.includes(g.id));
      const newLog: WearLog = {
        id: logId,
        ownerId,
        title: clampStr(title, 120),
        dateLabel: clampStr(dateLabel, 40),
        itemCount: Math.max(1, Math.min(20, uniqueIds.length)),
        source: clampStr(source, 60),
        garmentIds: uniqueIds,
        thumbnailUrl: clampUrl(firstGarment?.imageUrl || ''),
      };

      if (user) {
        const batch = writeBatch(db);
        batch.set(doc(db, 'users', user.uid, 'wearLogs', logId), {
          ownerId: user.uid,
          title: newLog.title,
          dateLabel: newLog.dateLabel,
          itemCount: newLog.itemCount,
          source: newLog.source,
          garmentIds: newLog.garmentIds,
          thumbnailUrl: newLog.thumbnailUrl,
          createdAt: serverTimestamp(),
        });
        for (const gid of uniqueIds) {
          const g = garments.find((item) => item.id === gid);
          if (g) {
            batch.update(doc(db, 'users', user.uid, 'garments', gid), {
              wears: Math.min(10000, g.wears + 1),
              lastWorn: newLog.dateLabel,
              updatedAt: serverTimestamp(),
            });
          }
        }
        await batch.commit().catch((err) => {
          handleFirestoreError(err, OperationType.WRITE, `users/${user.uid}/wearLogs/${logId}`);
        });
      }

      setWearLogs((prev) => [newLog, ...prev]);
      setGarments((prev) =>
        prev.map((g) =>
          uniqueIds.includes(g.id)
            ? { ...g, wears: g.wears + 1, lastWorn: newLog.dateLabel }
            : g
        )
      );
    },
    [garments, user]
  );

  const scheduleOutfit = useCallback(
    async (dayNumber: number, dayLabel: string, occasion: string, garmentIds: string[]) => {
      const selectedGarments = garmentIds
        .map((id) => garments.find((g) => g.id === id))
        .filter((g): g is Garment => Boolean(g));
      const summary = selectedGarments
        .slice(0, 4)
        .map((g) => g.name)
        .join(' · ');
      const shortLabel = occasion.split(' ')[0].slice(0, 16);
      const entryId = `cal-dec-${dayNumber}`;
      const ownerId = user?.uid ?? 'demo-user';
      const entry: CalendarEntry = {
        id: entryId,
        ownerId,
        dayNumber,
        dayLabel: clampStr(dayLabel, 40),
        occasion: clampStr(occasion, 80),
        shortLabel: clampStr(shortLabel, 24),
        status: 'Scheduled',
        summary: clampStr(summary || 'Curated outfit', 200),
        garmentIds: garmentIds.slice(0, 8),
      };

      if (user) {
        const exists = calendarEntries.some((e) => e.id === entryId);
        if (exists) {
          await updateDoc(doc(db, 'users', user.uid, 'calendarEntries', entryId), {
            dayNumber: entry.dayNumber,
            dayLabel: entry.dayLabel,
            occasion: entry.occasion,
            shortLabel: entry.shortLabel,
            status: entry.status,
            summary: entry.summary,
            garmentIds: entry.garmentIds,
            updatedAt: serverTimestamp(),
          }).catch((err) => {
            handleFirestoreError(err, OperationType.UPDATE, `users/${user.uid}/calendarEntries/${entryId}`);
          });
        } else {
          await setDoc(doc(db, 'users', user.uid, 'calendarEntries', entryId), {
            ownerId: user.uid,
            dayNumber: entry.dayNumber,
            dayLabel: entry.dayLabel,
            occasion: entry.occasion,
            shortLabel: entry.shortLabel,
            status: entry.status,
            summary: entry.summary,
            garmentIds: entry.garmentIds,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          }).catch((err) => {
            handleFirestoreError(err, OperationType.CREATE, `users/${user.uid}/calendarEntries/${entryId}`);
          });
        }
      }

      setCalendarEntries((prev) => {
        const next = prev.filter((e) => e.dayNumber !== dayNumber);
        return [...next, entry].sort((a, b) => a.dayNumber - b.dayNumber);
      });
    },
    [calendarEntries, garments, user]
  );

  const removeCalendarEntry = useCallback(
    async (entryId: string) => {
      if (user) {
        await deleteDoc(doc(db, 'users', user.uid, 'calendarEntries', entryId)).catch((err) => {
          handleFirestoreError(err, OperationType.DELETE, `users/${user.uid}/calendarEntries/${entryId}`);
        });
      }
      setCalendarEntries((prev) => prev.filter((e) => e.id !== entryId));
    },
    [user]
  );

  const toggleGarmentPacked = useCallback(
    async (id: string) => {
      const target = garments.find((g) => g.id === id);
      if (!target) return;
      const nextPacked = !target.isPacked;

      if (user) {
        await updateDoc(doc(db, 'users', user.uid, 'garments', id), {
          isPacked: nextPacked,
          plannedCount: target.plannedCount,
          updatedAt: serverTimestamp(),
        }).catch((err) => {
          handleFirestoreError(err, OperationType.UPDATE, `users/${user.uid}/garments/${id}`);
        });
      }

      setGarments((prev) =>
        prev.map((g) => (g.id === id ? { ...g, isPacked: nextPacked } : g))
      );
    },
    [garments, user]
  );

  const updateTripPlan = useCallback(
    async (updates: {
      destination?: string;
      duration?: string;
      forecast?: string;
      weightKg?: number;
      itinerary?: TripItineraryDay[];
      packedIds?: string[];
    }) => {
      const tripId = trip.id || 'tokyo-oct-2026';
      const nextTrip: TripPlan = {
        ...trip,
        id: tripId,
        ownerId: user?.uid ?? 'demo-user',
        destination: clampStr(updates.destination ?? trip.destination, 80) || trip.destination,
        duration: clampStr(updates.duration ?? trip.duration, 40),
        forecast: clampStr(updates.forecast ?? trip.forecast, 60),
        weightKg: Math.max(0, Math.min(100, Number(updates.weightKg ?? trip.weightKg) || 0)),
        itinerary: (updates.itinerary ?? trip.itinerary).slice(0, 10),
      };

      if (user) {
        const snap = await getDoc(doc(db, 'users', user.uid, 'trips', tripId));
        if (snap.exists()) {
          await updateDoc(doc(db, 'users', user.uid, 'trips', tripId), {
            destination: nextTrip.destination,
            duration: nextTrip.duration,
            forecast: nextTrip.forecast,
            weightKg: nextTrip.weightKg,
            itinerary: nextTrip.itinerary,
            updatedAt: serverTimestamp(),
          }).catch((err) => {
            handleFirestoreError(err, OperationType.UPDATE, `users/${user.uid}/trips/${tripId}`);
          });
        } else {
          await setDoc(doc(db, 'users', user.uid, 'trips', tripId), {
            ownerId: user.uid,
            destination: nextTrip.destination,
            duration: nextTrip.duration,
            forecast: nextTrip.forecast,
            weightKg: nextTrip.weightKg,
            itinerary: nextTrip.itinerary,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          }).catch((err) => {
            handleFirestoreError(err, OperationType.CREATE, `users/${user.uid}/trips/${tripId}`);
          });
        }

        if (updates.packedIds) {
          const packedSet = new Set(updates.packedIds);
          const batch = writeBatch(db);
          for (const g of garments) {
            const desired = packedSet.has(g.id);
            if (g.isPacked !== desired) {
              batch.update(doc(db, 'users', user.uid, 'garments', g.id), {
                isPacked: desired,
                plannedCount: g.plannedCount,
                updatedAt: serverTimestamp(),
              });
            }
          }
          await batch.commit().catch((err) => {
            handleFirestoreError(err, OperationType.WRITE, `users/${user.uid}/garments`);
          });
        }
      }

      setTrip(nextTrip);
      if (updates.packedIds) {
        const packedSet = new Set(updates.packedIds);
        setGarments((prev) =>
          prev.map((g) => ({ ...g, isPacked: packedSet.has(g.id) }))
        );
      }
    },
    [garments, trip, user]
  );

  const saveProfile = useCallback(
    async (
      updates: Partial<
        Pick<
          UserProfile,
          | 'displayName'
          | 'city'
          | 'favouritePalette'
          | 'preferredAesthetics'
          | 'visionAutoTag'
          | 'duplicateDetection'
          | 'privateVault'
          | 'avatarUrl'
        >
      >
    ) => {
      const next: UserProfile = {
        ...profile,
        ...updates,
        displayName: clampStr(updates.displayName ?? profile.displayName, 80) || profile.displayName,
        city: clampStr(updates.city ?? profile.city, 80),
        favouritePalette: clampStr(updates.favouritePalette ?? profile.favouritePalette, 160),
        preferredAesthetics: (updates.preferredAesthetics ?? profile.preferredAesthetics).slice(0, 8),
        avatarUrl: updates.avatarUrl ?? profile.avatarUrl,
      };

      if (user) {
        await updateDoc(doc(db, 'users', user.uid), {
          displayName: next.displayName,
          city: next.city,
          favouritePalette: next.favouritePalette,
          preferredAesthetics: next.preferredAesthetics,
          visionAutoTag: next.visionAutoTag,
          duplicateDetection: next.duplicateDetection,
          privateVault: next.privateVault,
          avatarUrl: clampUrl(next.avatarUrl),
          updatedAt: serverTimestamp(),
        }).catch((err) => {
          handleFirestoreError(err, OperationType.UPDATE, `users/${user.uid}`);
        });
      }

      setProfile(next);
    },
    [profile, user]
  );

  // When signed into guest preview with the 8 featured items, reflect the full 64-piece baseline plus any newly added pieces
  const totalCatalogPieces = user
    ? garments.length
    : Math.max(garments.length, CATALOG_BASELINE.totalPieces + (garments.length - SEED_GARMENTS.length));

  const value: WardrobeContextValue = {
    route,
    navigate,
    theme,
    toggleTheme,
    authReady,
    user,
    isAuthenticated: Boolean(user),
    syncingCloud,
    cloudEmpty,
    cloudError,
    clearCloudError: () => setCloudError(null),
    signInWithGoogle,
    signOutUser,
    deleteUserAccount,
    seedStarterWardrobeToCloud,
    profile,
    garments,
    wearLogs,
    calendarEntries,
    trip,
    totalCatalogPieces,
    addGarment,
    updateGarmentStatus,
    deleteGarment,
    logOutfitWear,
    scheduleOutfit,
    removeCalendarEntry,
    toggleGarmentPacked,
    updateTripPlan,
    saveProfile,
    focusGarmentId,
    setFocusGarmentId,
  };

  return (
    <WardrobeContext.Provider value={value}>{children}</WardrobeContext.Provider>
  );
}

export function useWardrobe(): WardrobeContextValue {
  const ctx = useContext(WardrobeContext);
  if (!ctx) {
    throw new Error('useWardrobe must be used inside WardrobeProvider');
  }
  return ctx;
}
