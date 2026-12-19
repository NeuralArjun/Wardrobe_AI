import { useEffect, useRef, useState, type ChangeEvent } from 'react';
import { SafeImage } from '../components/SafeImage';
import { useWardrobe } from '../context/WardrobeContext';

const AESTHETIC_OPTIONS = [
  'Minimalist',
  'Tailored',
  'Monochrome',
  'Architectural',
  'Classic',
  'Relaxed Luxury',
];

export function ProfileSettingsPage() {
  const {
    profile,
    isAuthenticated,
    signInWithGoogle,
    signOutUser,
    deleteUserAccount,
    saveProfile,
    theme,
    toggleTheme,
    navigate,
  } = useWardrobe();

  const fileInputRef = useRef<HTMLInputElement>(null);

  const [displayName, setDisplayName] = useState(profile.displayName);
  const [city, setCity] = useState(profile.city);
  const [favouritePalette, setFavouritePalette] = useState(profile.favouritePalette);
  const [preferredAesthetics, setPreferredAesthetics] = useState<string[]>(profile.preferredAesthetics);
  const [visionAutoTag, setVisionAutoTag] = useState(profile.visionAutoTag);
  const [duplicateDetection, setDuplicateDetection] = useState(profile.duplicateDetection);
  const [privateVault, setPrivateVault] = useState(profile.privateVault);
  const [avatarUrl, setAvatarUrl] = useState(profile.avatarUrl);

  const [saving, setSaving] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    setDisplayName(profile.displayName);
    setCity(profile.city);
    setFavouritePalette(profile.favouritePalette);
    setPreferredAesthetics(profile.preferredAesthetics);
    setVisionAutoTag(profile.visionAutoTag);
    setDuplicateDetection(profile.duplicateDetection);
    setPrivateVault(profile.privateVault);
    setAvatarUrl(profile.avatarUrl);
  }, [profile]);

  const showToast = (msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast(null), 3000);
  };

  const toggleAesthetic = (item: string) => {
    setPreferredAesthetics((prev) =>
      prev.includes(item) ? prev.filter((x) => x !== item) : [...prev, item]
    );
  };

  const handleAvatarUpload = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      setAvatarUrl(String(reader.result || ''));
    };
    reader.readAsDataURL(file);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError(null);
    try {
      await saveProfile({
        displayName,
        city,
        favouritePalette,
        preferredAesthetics,
        visionAutoTag,
        duplicateDetection,
        privateVault,
        avatarUrl,
      });
      showToast('Profile and preferences saved.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save settings.');
    } finally {
      setSaving(false);
    }
  };

  const handleGoogleSignIn = async () => {
    setError(null);
    try {
      await signInWithGoogle();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Google sign-in was cancelled or failed.');
    }
  };

  return (
    <div className="max-w-[960px] mx-auto flex flex-col gap-gutter-xl">
      {toast && (
        <div
          role="status"
          className="fixed bottom-20 md:bottom-6 right-6 z-40 px-gutter-md py-gutter-sm rounded bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-sm shadow-sm"
        >
          {toast}
        </div>
      )}

      <header className="flex flex-col gap-gutter-xs border-b border-light-outline-variant dark:border-dark-outline-variant pb-gutter-lg">
        <h1 className="font-headline text-display-sm md:text-display-lg text-light-on-surface dark:text-dark-on-surface">
          Profile &amp; Settings
        </h1>
        <p className="font-body text-body-lg text-light-on-surface-variant dark:text-dark-on-surface-variant">
          Manage your identity, style profile, privacy preferences, and cloud vault session.
        </p>
      </header>

      {error && (
        <div className="flex items-center gap-gutter-sm p-gutter-md rounded border border-light-error dark:border-dark-error bg-light-error/10 text-light-error dark:text-dark-error">
          <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
            error
          </span>
          <p className="font-body text-body-md">{error}</p>
        </div>
      )}

      <form onSubmit={handleSave} className="flex flex-col gap-gutter-lg">
        {/* Account Identity */}
        <section className="p-card-padding-lg rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low flex flex-col gap-gutter-md">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-gutter-md">
            <div className="flex items-center gap-gutter-md">
              <SafeImage
                src={avatarUrl}
                alt={displayName}
                fallbackIcon="person"
                className="w-16 h-16 rounded-full object-cover border border-light-outline-variant dark:border-dark-outline-variant shrink-0"
              />
              <div className="flex flex-col gap-0.5">
                <h2 className="font-headline text-headline-md">{displayName}</h2>
                <span className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  {profile.email}
                </span>
                <span className="font-mono text-mono-sm text-light-secondary dark:text-dark-secondary">
                  {isAuthenticated ? 'Cloud Vault Synced' : 'Guest Preview · Local Storage'}
                </span>
              </div>
            </div>

            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={handleAvatarUpload}
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="px-gutter-md py-gutter-xs rounded border border-light-outline-variant dark:border-dark-outline-variant font-label text-label-sm self-start sm:self-auto"
            >
              Change Photo
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-md pt-gutter-sm border-t border-light-outline-variant dark:border-dark-outline-variant">
            <label className="flex flex-col gap-1">
              <span className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                Display Name
              </span>
              <input
                type="text"
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                className="px-gutter-md py-gutter-sm rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface font-body text-body-md"
              />
            </label>

            <label className="flex flex-col gap-1">
              <span className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                Weather Location
              </span>
              <input
                type="text"
                value={city}
                onChange={(e) => setCity(e.target.value)}
                className="px-gutter-md py-gutter-sm rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface font-body text-body-md"
              />
            </label>
          </div>
        </section>

        {/* Style & Weather Preferences */}
        <section className="p-card-padding-lg rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low flex flex-col gap-gutter-md">
          <div className="flex items-center justify-between">
            <h2 className="font-headline text-headline-md">Style &amp; Appearance</h2>
            <button
              type="button"
              onClick={toggleTheme}
              className="inline-flex items-center gap-gutter-xs px-gutter-sm py-1 rounded border border-light-outline-variant dark:border-dark-outline-variant font-label text-label-sm"
            >
              <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                {theme === 'dark' ? 'light_mode' : 'dark_mode'}
              </span>
              <span>{theme === 'dark' ? 'Light Mode' : 'Dark Mode'}</span>
            </button>
          </div>

          <div className="flex flex-col gap-gutter-xs">
            <span className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Preferred Aesthetics
            </span>
            <div className="flex flex-wrap gap-gutter-xs">
              {AESTHETIC_OPTIONS.map((item) => {
                const active = preferredAesthetics.includes(item);
                return (
                  <button
                    key={item}
                    type="button"
                    onClick={() => toggleAesthetic(item)}
                    className={
                      active
                        ? 'px-gutter-md py-gutter-xs rounded-full bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-sm'
                        : 'px-gutter-md py-gutter-xs rounded-full border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface-variant dark:text-dark-on-surface-variant font-label text-label-sm'
                    }
                  >
                    {item}
                  </button>
                );
              })}
            </div>
          </div>

          <label className="flex flex-col gap-1">
            <span className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Favourite Color Palette
            </span>
            <input
              type="text"
              value={favouritePalette}
              onChange={(e) => setFavouritePalette(e.target.value)}
              className="px-gutter-md py-gutter-sm rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface font-body text-body-md"
            />
          </label>
        </section>

        {/* AI & Privacy Controls */}
        <section className="p-card-padding-lg rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low flex flex-col gap-gutter-md">
          <h2 className="font-headline text-headline-md">AI &amp; Privacy Controls</h2>

          <label className="flex items-start gap-gutter-sm cursor-pointer">
            <input
              type="checkbox"
              checked={visionAutoTag}
              onChange={(e) => setVisionAutoTag(e.target.checked)}
              className="mt-1 w-4 h-4 accent-[#121316] dark:accent-[#E4E2DE]"
            />
            <span className="flex flex-col">
              <span className="font-label text-label-lg">Auto-run AI Vision on upload</span>
              <span className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                Automatically extract category, material, and care details when you select a garment photo.
              </span>
            </span>
          </label>

          <label className="flex items-start gap-gutter-sm cursor-pointer">
            <input
              type="checkbox"
              checked={duplicateDetection}
              onChange={(e) => setDuplicateDetection(e.target.checked)}
              className="mt-1 w-4 h-4 accent-[#121316] dark:accent-[#E4E2DE]"
            />
            <span className="flex flex-col">
              <span className="font-label text-label-lg">Duplicate detection alerts</span>
              <span className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                Highlight similar existing items when adding new pieces or evaluating purchases.
              </span>
            </span>
          </label>

          <label className="flex items-start gap-gutter-sm cursor-pointer">
            <input
              type="checkbox"
              checked={privateVault}
              onChange={(e) => setPrivateVault(e.target.checked)}
              className="mt-1 w-4 h-4 accent-[#121316] dark:accent-[#E4E2DE]"
            />
            <span className="flex flex-col">
              <span className="font-label text-label-lg">Isolated personal vault</span>
              <span className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                Keep your wardrobe catalog private and strictly scoped to your authenticated account.
              </span>
            </span>
          </label>

          <div className="flex justify-end pt-gutter-sm border-t border-light-outline-variant dark:border-dark-outline-variant">
            <button
              type="submit"
              disabled={saving}
              className="px-gutter-lg py-gutter-sm rounded bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-lg hover:opacity-90 disabled:opacity-60"
            >
              {saving ? 'Saving…' : 'Save Changes'}
            </button>
          </div>
        </section>
      </form>

      {/* Account Session */}
      <section className="p-card-padding-lg rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container flex flex-col gap-gutter-md">
        <h2 className="font-headline text-headline-md">Account Session</h2>

        <div className="flex flex-wrap items-center justify-between gap-gutter-md">
          {isAuthenticated ? (
            <button
              type="button"
              onClick={() => void signOutUser()}
              className="px-gutter-md py-gutter-sm rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low font-label text-label-lg hover:bg-light-surface-container"
            >
              Sign Out
            </button>
          ) : (
            <div className="flex flex-wrap gap-gutter-sm">
              <button
                type="button"
                onClick={() => void handleGoogleSignIn()}
                className="px-gutter-md py-gutter-sm rounded bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-lg hover:opacity-90"
              >
                Continue with Google
              </button>
              <button
                type="button"
                onClick={() => navigate('signin')}
                className="px-gutter-md py-gutter-sm rounded border border-light-outline-variant dark:border-dark-outline-variant font-label text-label-lg"
              >
                Open Sign In Screen
              </button>
            </div>
          )}

          {!confirmDelete ? (
            <button
              type="button"
              onClick={() => setConfirmDelete(true)}
              className="font-label text-label-sm text-light-error dark:text-dark-error hover:underline"
            >
              {isAuthenticated ? 'Delete Account' : 'Reset Local Preview'}
            </button>
          ) : (
            <div className="flex items-center gap-gutter-sm px-gutter-md py-gutter-xs rounded border border-light-error/40 bg-light-error/10">
              <span className="font-label text-label-sm text-light-error dark:text-dark-error">
                Confirm permanent action?
              </span>
              <button
                type="button"
                onClick={() => setConfirmDelete(false)}
                className="font-label text-label-sm text-light-on-surface-variant"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => void deleteUserAccount()}
                className="font-label text-label-sm text-light-error dark:text-dark-error underline"
              >
                Confirm
              </button>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
