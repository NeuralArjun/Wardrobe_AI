import { useState } from 'react';
import { SafeImage } from '../components/SafeImage';
import { useWardrobe } from '../context/WardrobeContext';

const DECEMBER_DAYS = [
  { day: 13, weekday: 'Sun' },
  { day: 14, weekday: 'Mon' },
  { day: 15, weekday: 'Tue' },
  { day: 16, weekday: 'Wed' },
  { day: 17, weekday: 'Thu' },
  { day: 18, weekday: 'Fri' },
  { day: 19, weekday: 'Sat' },
  { day: 20, weekday: 'Sun' },
  { day: 21, weekday: 'Mon' },
  { day: 22, weekday: 'Tue' },
  { day: 23, weekday: 'Wed' },
  { day: 24, weekday: 'Thu' },
  { day: 25, weekday: 'Fri' },
  { day: 26, weekday: 'Sat' },
];

export function OutfitCalendarPage() {
  const { calendarEntries, garments, removeCalendarEntry, navigate } = useWardrobe();
  const [selectedDay, setSelectedDay] = useState<number>(19);
  const [toast, setToast] = useState<string | null>(null);

  const activeEntry = calendarEntries.find((e) => e.dayNumber === selectedDay) ?? null;
  const activeGarments = activeEntry
    ? activeEntry.garmentIds
        .map((id) => garments.find((g) => g.id === id))
        .filter((g): g is NonNullable<typeof g> => Boolean(g))
    : [];

  const handleRemove = async () => {
    if (!activeEntry) return;
    await removeCalendarEntry(activeEntry.id);
    setToast(`Removed outfit scheduled for ${activeEntry.dayLabel}.`);
    window.setTimeout(() => setToast(null), 2800);
  };

  return (
    <div className="max-w-[1280px] mx-auto flex flex-col gap-gutter-xl">
      {toast && (
        <div
          role="status"
          className="fixed bottom-20 md:bottom-6 right-6 z-40 px-gutter-md py-gutter-sm rounded bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-sm shadow-sm"
        >
          {toast}
        </div>
      )}

      <header className="flex flex-col gap-gutter-md md:flex-row md:items-end md:justify-between border-b border-light-outline-variant dark:border-dark-outline-variant pb-gutter-lg">
        <div className="flex flex-col gap-gutter-xs">
          <span className="font-mono text-mono-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
            December 2026
          </span>
          <h1 className="font-headline text-display-sm md:text-display-lg text-light-on-surface dark:text-dark-on-surface">
            Outfit Calendar
          </h1>
          <p className="font-body text-body-lg text-light-on-surface-variant dark:text-dark-on-surface-variant">
            Plan upcoming occasions and review your logged wear history across the two-week schedule.
          </p>
        </div>

        <button
          type="button"
          onClick={() => navigate('studio')}
          className="inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-sm rounded bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-lg hover:opacity-90 whitespace-nowrap self-start md:self-auto"
        >
          <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
            auto_awesome
          </span>
          <span>Plan in Studio</span>
        </button>
      </header>

      <section className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg">
        {/* Left 7-col Calendar Grid */}
        <div className="lg:col-span-7 flex flex-col gap-gutter-md">
          <div className="grid grid-cols-2 sm:grid-cols-7 gap-gutter-sm">
            {DECEMBER_DAYS.map(({ day, weekday }) => {
              const entry = calendarEntries.find((e) => e.dayNumber === day);
              const isSelected = selectedDay === day;
              const isToday = day === 19;

              return (
                <button
                  key={day}
                  type="button"
                  onClick={() => setSelectedDay(day)}
                  aria-pressed={isSelected}
                  className={`flex flex-col justify-between min-h-[108px] p-gutter-sm rounded-md border text-left transition-colors ${
                    isSelected
                      ? 'border-light-primary dark:border-dark-primary bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary'
                      : 'border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low hover:border-light-primary dark:hover:border-dark-primary'
                  }`}
                >
                  <div className="flex items-center justify-between w-full">
                    <span className="font-label text-label-sm opacity-75">{weekday}</span>
                    {isToday && (
                      <span
                        className={`w-1.5 h-1.5 rounded-full ${
                          isSelected ? 'bg-light-on-primary dark:bg-dark-on-primary' : 'bg-light-secondary dark:bg-dark-secondary'
                        }`}
                        aria-label="Today"
                      />
                    )}
                  </div>

                  <span className="font-mono text-headline-sm tabular-nums">{day}</span>

                  {entry ? (
                    <span
                      className={`px-1.5 py-0.5 rounded font-label text-label-sm truncate ${
                        isSelected
                          ? 'bg-white/20 text-white dark:bg-black/20 dark:text-dark-on-primary'
                          : entry.status === 'Worn'
                            ? 'bg-light-success/15 text-light-success dark:text-dark-success'
                            : 'bg-light-secondary-container text-light-on-secondary-container dark:bg-dark-secondary-container dark:text-dark-on-secondary-container'
                      }`}
                    >
                      {entry.shortLabel}
                    </span>
                  ) : (
                    <span className="font-label text-label-sm opacity-40">Open</span>
                  )}
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center gap-gutter-md font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-sm bg-light-success/40" aria-hidden="true" />
              Worn
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-sm bg-light-secondary-container" aria-hidden="true" />
              Scheduled
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-light-secondary dark:bg-dark-secondary" aria-hidden="true" />
              Today (Dec 19)
            </span>
          </div>
        </div>

        {/* Right 5-col Inspector */}
        <aside className="lg:col-span-5 p-card-padding-lg rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low flex flex-col justify-between gap-gutter-lg">
          {activeEntry ? (
            <>
              <div className="flex flex-col gap-gutter-md">
                <div className="flex items-center justify-between gap-gutter-sm">
                  <span className="font-mono text-mono-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    {activeEntry.dayLabel}
                  </span>
                  <span
                    className={`px-gutter-sm py-0.5 rounded-full font-label text-label-sm ${
                      activeEntry.status === 'Worn'
                        ? 'bg-light-success/15 text-light-success dark:text-dark-success'
                        : 'bg-light-secondary-container text-light-on-secondary-container dark:bg-dark-secondary-container dark:text-dark-on-secondary-container'
                    }`}
                  >
                    {activeEntry.status}
                  </span>
                </div>

                <div>
                  <h2 className="font-headline text-headline-lg text-light-on-surface dark:text-dark-on-surface">
                    {activeEntry.occasion}
                  </h2>
                  <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant mt-1">
                    {activeEntry.summary}
                  </p>
                </div>

                <div className="grid grid-cols-3 gap-gutter-sm">
                  {activeGarments.slice(0, 3).map((g) => (
                    <div key={g.id} className="flex flex-col gap-1">
                      <div className="aspect-[3/4] rounded overflow-hidden border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container dark:bg-dark-surface-container">
                        <SafeImage
                          src={g.imageUrl}
                          alt={g.name}
                          fallbackLabel={g.category}
                          className="w-full h-full object-cover"
                        />
                      </div>
                      <span className="font-label text-label-sm truncate">{g.name}</span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-gutter-sm pt-gutter-sm border-t border-light-outline-variant dark:border-dark-outline-variant">
                <button
                  type="button"
                  onClick={() => navigate('studio')}
                  className="px-gutter-md py-gutter-sm rounded bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-sm hover:opacity-90"
                >
                  Swap Look
                </button>
                <button
                  type="button"
                  onClick={() => void handleRemove()}
                  className="px-gutter-md py-gutter-sm rounded border border-light-outline-variant dark:border-dark-outline-variant text-light-error dark:text-dark-error font-label text-label-sm hover:bg-light-error/10"
                >
                  Remove
                </button>
              </div>
            </>
          ) : (
            <div className="flex flex-col items-center justify-center text-center gap-gutter-md py-gutter-xl">
              <span className="material-symbols-outlined text-[36px] text-light-on-surface-variant opacity-50" aria-hidden="true">
                calendar_today
              </span>
              <div className="flex flex-col gap-1">
                <h2 className="font-headline text-headline-md">Dec {selectedDay}, 2026</h2>
                <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  No outfit scheduled for this day yet.
                </p>
              </div>
              <button
                type="button"
                onClick={() => navigate('studio')}
                className="px-gutter-md py-gutter-sm rounded bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-sm"
              >
                Assign Outfit from Studio
              </button>
            </div>
          )}
        </aside>
      </section>
    </div>
  );
}
