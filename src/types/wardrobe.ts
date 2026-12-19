export type GarmentCategory =
  | 'outerwear'
  | 'tops'
  | 'bottoms'
  | 'footwear'
  | 'dresses'
  | 'accessories';

export type CareStatus = 'ready' | 'laundry' | 'dry-clean' | 'ironing';

export type PageRoute =
  | 'home'
  | 'wardrobe'
  | 'add'
  | 'studio'
  | 'analytics'
  | 'calendar'
  | 'laundry'
  | 'shopping'
  | 'travel'
  | 'profile'
  | 'signin'
  | 'register';

export interface Garment {
  id: string;
  ownerId: string;
  name: string;
  brand: string;
  category: GarmentCategory;
  subcategory: string;
  color: string;
  material: string;
  season: string;
  formality: string;
  price: number;
  wears: number;
  status: CareStatus;
  careNote: string;
  lastWorn: string;
  imageUrl: string;
  isPacked: boolean;
  plannedCount: number;
}

export interface WearLog {
  id: string;
  ownerId: string;
  title: string;
  dateLabel: string;
  itemCount: number;
  source: string;
  garmentIds: string[];
  thumbnailUrl: string;
}

export interface CalendarEntry {
  id: string;
  ownerId: string;
  dayNumber: number;
  dayLabel: string;
  occasion: string;
  shortLabel: string;
  status: 'Scheduled' | 'Worn';
  summary: string;
  garmentIds: string[];
}

export interface TripItineraryDay {
  day: string;
  temp: string;
  outfit: string;
}

export interface TripPlan {
  id: string;
  ownerId: string;
  destination: string;
  duration: string;
  forecast: string;
  weightKg: number;
  itinerary: TripItineraryDay[];
}

export interface UserProfile {
  ownerId: string;
  displayName: string;
  email: string;
  city: string;
  favouritePalette: string;
  preferredAesthetics: string[];
  visionAutoTag: boolean;
  duplicateDetection: boolean;
  privateVault: boolean;
  avatarUrl: string;
}

export interface OutfitCombination {
  tier: string;
  score: number;
  title: string;
  rationale: string;
  garmentIds: string[];
}

export interface PurchaseEvaluation {
  productName: string;
  verdict: 'Good Addition' | 'Consider Alternatives' | 'Skip Duplicate';
  matchPct: number;
  headline: string;
  summary: string;
  newCombos: number;
  similarityPct: number;
  estimatedCpw: number;
  matchingGarmentIds: string[];
}
