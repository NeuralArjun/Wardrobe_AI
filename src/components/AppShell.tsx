import { type ReactNode } from 'react';
import { useWardrobe } from '../context/WardrobeContext';
import type { PageRoute } from '../types/wardrobe';
import { SafeImage } from './SafeImage';

interface NavItem {
  route: PageRoute;
  label: string;
  mobileLabel: string;
  icon: string;
}

const PRIMARY_NAV: NavItem[] = [
  { route: 'home', label: 'Home Dashboard', mobileLabel: 'Home', icon: 'home' },
  { route: 'wardrobe', label: 'My Wardrobe', mobileLabel: 'Wardrobe', icon: 'checkroom' },
  { route: 'add', label: 'Add Clothing', mobileLabel: 'Add', icon: 'add_a_photo' },
  { route: 'studio', label: 'AI Outfit Studio', mobileLabel: 'Studio', icon: 'auto_awesome' },
  { route: 'analytics', label: 'Analytics', mobileLabel: 'Analytics', icon: 'insights' },
];

export function AppShell({ children }: { children: ReactNode }) {
  const {
    route,
    navigate,
    theme,
    toggleTheme,
    profile,
    garments,
    calendarEntries,
    totalCatalogPieces,
    isAuthenticated,
  } = useWardrobe();

  const careCount = garments.filter((g) => g.status !== 'ready').length;
  const scheduledCount = calendarEntries.filter((e) => e.status === 'Scheduled').length;
  const packedCount = garments.length;

  const isSecondaryGroup =
    route === 'calendar' || route === 'laundry' || route === 'shopping' || route === 'travel' || route === 'profile';

  const mobileItems = isSecondaryGroup
    ? [
        { route: 'home' as PageRoute, label: 'Home', icon: 'home' },
        { route: 'wardrobe' as PageRoute, label: 'Wardrobe', icon: 'checkroom' },
        { route: 'calendar' as PageRoute, label: 'Calendar', icon: 'calendar_month' },
        { route: 'laundry' as PageRoute, label: 'Laundry', icon: 'local_laundry_service' },
        { route: 'travel' as PageRoute, label: 'Travel', icon: 'luggage' },
      ]
    : PRIMARY_NAV.map((item) => ({
        route: item.route,
        label: item.mobileLabel,
        icon: item.icon,
      }));

  const cityShort = (profile.city || 'San Francisco').split(',')[0].trim();

  return (
    <div className="min-h-screen flex bg-light-surface dark:bg-dark-surface text-light-on-surface dark:text-dark-on-surface">
      {/* Persistent Desktop Sidebar */}
      <aside className="hidden md:flex md:w-60 md:flex-col md:justify-between border-r border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container-low p-gutter-lg shrink-0 min-h-screen sticky top-0 h-screen overflow-y-auto">
        <div className="flex flex-col gap-gutter-xl">
          <button
            type="button"
            onClick={() => navigate('home')}
            className="flex flex-col gap-gutter-xs text-left"
          >
            <span className="font-headline text-headline-md text-light-on-surface dark:text-dark-on-surface tracking-tight">
              WARDROBE AI
            </span>
            <span className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Your Style. Your Intelligence.
            </span>
          </button>

          <nav aria-label="Primary Navigation" className="flex flex-col gap-gutter-xs">
            {PRIMARY_NAV.map((item) => {
              const active = route === item.route;
              return (
                <button
                  key={item.route}
                  type="button"
                  onClick={() => navigate(item.route)}
                  aria-current={active ? 'page' : undefined}
                  className={
                    active
                      ? 'flex items-center gap-gutter-sm px-gutter-md py-gutter-sm rounded bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary text-left whitespace-nowrap'
                      : 'flex items-center gap-gutter-sm px-gutter-md py-gutter-sm rounded text-light-on-surface-variant dark:text-dark-on-surface-variant hover:bg-light-surface-container dark:hover:bg-dark-surface-container hover:text-light-on-surface dark:hover:text-dark-on-surface transition-colors duration-state-change text-left whitespace-nowrap'
                  }
                >
                  <span
                    className={`material-symbols-outlined text-[20px] shrink-0 ${active ? 'material-symbols-filled' : ''}`}
                    aria-hidden="true"
                  >
                    {item.icon}
                  </span>
                  <span className="font-label text-label-lg">{item.label}</span>
                </button>
              );
            })}
          </nav>

          <div className="border-t border-light-outline-variant dark:border-dark-outline-variant pt-gutter-md flex flex-col gap-gutter-xs">
            <span className="px-gutter-md font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Care &amp; Planning
            </span>

            <button
              type="button"
              onClick={() => navigate('calendar')}
              aria-current={route === 'calendar' ? 'page' : undefined}
              className={
                route === 'calendar'
                  ? 'flex items-center justify-between px-gutter-md py-gutter-xs rounded bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary text-left whitespace-nowrap'
                  : 'flex items-center justify-between px-gutter-md py-gutter-xs rounded text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface hover:bg-light-surface-container dark:hover:bg-dark-surface-container transition-colors text-left whitespace-nowrap'
              }
            >
              <span className="font-body text-body-md">Outfit Calendar</span>
              <span className="font-mono text-mono-sm tabular-nums">{scheduledCount}</span>
            </button>

            <button
              type="button"
              onClick={() => navigate('laundry')}
              aria-current={route === 'laundry' ? 'page' : undefined}
              className={
                route === 'laundry'
                  ? 'flex items-center justify-between px-gutter-md py-gutter-xs rounded bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary text-left whitespace-nowrap'
                  : 'flex items-center justify-between px-gutter-md py-gutter-xs rounded text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface hover:bg-light-surface-container dark:hover:bg-dark-surface-container transition-colors text-left whitespace-nowrap'
              }
            >
              <span className="font-body text-body-md">Laundry Manager</span>
              <span className="font-mono text-mono-sm tabular-nums">{careCount}</span>
            </button>

            <button
              type="button"
              onClick={() => navigate('shopping')}
              aria-current={route === 'shopping' ? 'page' : undefined}
              className={
                route === 'shopping'
                  ? 'flex items-center justify-between px-gutter-md py-gutter-xs rounded bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary text-left whitespace-nowrap'
                  : 'flex items-center justify-between px-gutter-md py-gutter-xs rounded text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface hover:bg-light-surface-container dark:hover:bg-dark-surface-container transition-colors text-left whitespace-nowrap'
              }
            >
              <span className="font-body text-body-md">Shopping Assistant</span>
            </button>

            <button
              type="button"
              onClick={() => navigate('travel')}
              aria-current={route === 'travel' ? 'page' : undefined}
              className={
                route === 'travel'
                  ? 'flex items-center justify-between px-gutter-md py-gutter-xs rounded bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary text-left whitespace-nowrap'
                  : 'flex items-center justify-between px-gutter-md py-gutter-xs rounded text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface hover:bg-light-surface-container dark:hover:bg-dark-surface-container transition-colors text-left whitespace-nowrap'
              }
            >
              <span className="font-body text-body-md">Travel Packing</span>
              <span className="font-mono text-mono-sm tabular-nums">{packedCount}</span>
            </button>
          </div>
        </div>

        <div className="flex flex-col gap-gutter-md pt-gutter-md border-t border-light-outline-variant dark:border-dark-outline-variant">
          <button
            type="button"
            onClick={toggleTheme}
            className="flex items-center justify-between w-full px-gutter-md py-gutter-xs rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-container dark:hover:bg-dark-surface-container-high transition-colors duration-state-change"
          >
            <span className="font-label text-label-sm">Appearance</span>
            <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
              {theme === 'dark' ? 'light_mode' : 'dark_mode'}
            </span>
          </button>

          <button
            type="button"
            onClick={() => navigate('profile')}
            aria-current={route === 'profile' ? 'page' : undefined}
            className={
              route === 'profile'
                ? 'flex items-center gap-gutter-sm rounded p-gutter-xs bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary text-left w-full'
                : 'flex items-center gap-gutter-sm rounded p-gutter-xs hover:bg-light-surface-container dark:hover:bg-dark-surface-container transition-colors duration-state-change text-left w-full'
            }
          >
            <SafeImage
              src={profile.avatarUrl}
              alt={profile.displayName}
              fallbackIcon="person"
              className="w-9 h-9 rounded-full object-cover border border-light-outline-variant dark:border-dark-outline-variant shrink-0"
            />
            <div className="flex flex-col min-w-0">
              <span className="font-label text-label-lg truncate">{profile.displayName}</span>
              <span className="font-mono text-mono-sm opacity-80 tabular-nums truncate">
                {cityShort} · {totalCatalogPieces} pcs
              </span>
            </div>
          </button>

          {!isAuthenticated && (
            <button
              type="button"
              onClick={() => navigate('signin')}
              className="flex items-center justify-center gap-gutter-xs px-gutter-md py-gutter-xs rounded text-light-secondary dark:text-dark-secondary hover:bg-light-secondary-container/40 dark:hover:bg-dark-secondary-container/40 font-label text-label-sm transition-colors"
            >
              <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                login
              </span>
              <span>Sign In to Sync</span>
            </button>
          )}
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 min-w-0 p-gutter-lg md:p-page-margin pb-24 md:pb-page-margin">
        {children}
      </main>

      {/* Mobile Bottom Navigation */}
      <nav
        aria-label="Mobile Navigation"
        className="md:hidden fixed bottom-0 inset-x-0 z-30 bg-light-surface-container-lowest dark:bg-dark-surface-container-low border-t border-light-outline-variant dark:border-dark-outline-variant flex items-center justify-around py-gutter-sm px-gutter-sm"
      >
        {mobileItems.map((item) => {
          const active = route === item.route;
          return (
            <button
              key={item.route}
              type="button"
              onClick={() => navigate(item.route)}
              aria-current={active ? 'page' : undefined}
              className={`flex flex-col items-center gap-gutter-xs min-w-[44px] min-h-[44px] justify-center ${
                active
                  ? 'text-light-primary dark:text-dark-primary'
                  : 'text-light-on-surface-variant dark:text-dark-on-surface-variant'
              }`}
            >
              <span
                className={`material-symbols-outlined text-[20px] ${active ? 'material-symbols-filled' : ''}`}
                aria-hidden="true"
              >
                {item.icon}
              </span>
              <span className="font-label text-label-sm">{item.label}</span>
            </button>
          );
        })}
      </nav>
    </div>
  );
}
