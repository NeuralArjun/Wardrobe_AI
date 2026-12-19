import { useState } from 'react';
import { SafeImage } from '../components/SafeImage';
import { useWardrobe } from '../context/WardrobeContext';
import { SEED_OUTFITS } from '../data/seed';
import type { OutfitCombination } from '../types/wardrobe';

const SCHEDULE_DAYS = [
  { dayNumber: 19, label: 'Dec 19, 2026' },
  { dayNumber: 20, label: 'Dec 20, 2026' },
  { dayNumber: 21, label: 'Dec 21, 2026' },
  { dayNumber: 22, label: 'Dec 22, 2026' },
  { dayNumber: 23, label: 'Dec 23, 2026' },
  { dayNumber: 24, label: 'Dec 24, 2026' },
];

export function AIOutfitStudioPage() {
  const {
    garments,
    focusGarmentId,
    setFocusGarmentId,
    logOutfitWear,
    scheduleOutfit,
    navigate,
  } = useWardrobe();

  const [occasion, setOccasion] = useState('Business Casual');
  const [style, setStyle] = useState('Minimalist Tailored');
  const [weather, setWeather] = useState('14°C · Overcast');
  const [anchorColor, setAnchorColor] = useState('Any Neutral');

  const [outfits, setOutfits] = useState<OutfitCombination[]>(SEED_OUTFITS);
  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [scheduleDay, setScheduleDay] = useState<number>(20);
  const [activeScheduleIdx, setActiveScheduleIdx] = useState<number | null>(null);

  const focusedGarment = focusGarmentId
    ? garments.find((g) => g.id === focusGarmentId) ?? null
    : null;

  const readyGarments = garments.filter((g) => g.status === 'ready');

  const showToast = (msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast(null), 3200);
  };

  const handleGenerate = async () => {
    setGenerating(true);
    setError(null);
    try {
      const resp = await fetch('/api/ai/outfits', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          occasion,
          style,
          weather,
          anchorColor,
          focusGarmentId: focusGarmentId ?? undefined,
          garments: readyGarments.map((g) => ({
            id: g.id,
            name: g.name,
            brand: g.brand,
            category: g.category,
            color: g.color,
            material: g.material,
            formality: g.formality,
            wears: g.wears,
          })),
        }),
      });
      const json = (await resp.json()) as { outfits?: OutfitCombination[]; error?: string };
      if (!resp.ok) {
        throw new Error(json.error || 'Could not generate outfits.');
      }
      if (Array.isArray(json.outfits) && json.outfits.length > 0) {
        setOutfits(json.outfits);
        showToast('Generated 3 fresh outfit combinations.');
      } else {
        throw new Error('AI returned no outfit combinations. Try adjusting your parameters.');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to generate outfits right now.');
    } finally {
      setGenerating(false);
    }
  };

  const handleLogWear = async (outfit: OutfitCombination) => {
    const validIds = outfit.garmentIds.filter((id) => garments.some((g) => g.id === id));
    const fallbackIds = validIds.length > 0 ? validIds : garments.slice(0, 3).map((g) => g.id);
    await logOutfitWear(fallbackIds, `${occasion} · ${outfit.title}`, 'Selected in AI Outfit Studio', 'Dec 19, 2026');
    showToast(`Logged “${outfit.title}” as worn today.`);
  };

  const handleSchedule = async (outfit: OutfitCombination) => {
    const chosen = SCHEDULE_DAYS.find((d) => d.dayNumber === scheduleDay) ?? SCHEDULE_DAYS[1];
    const validIds = outfit.garmentIds.filter((id) => garments.some((g) => g.id === id));
    const fallbackIds = validIds.length > 0 ? validIds : garments.slice(0, 3).map((g) => g.id);
    await scheduleOutfit(chosen.dayNumber, chosen.label, occasion, fallbackIds);
    setActiveScheduleIdx(null);
    showToast(`Scheduled “${outfit.title}” for ${chosen.label}.`);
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

      <header className="flex flex-col gap-gutter-xs border-b border-light-outline-variant dark:border-dark-outline-variant pb-gutter-lg">
        <h1 className="font-headline text-display-sm md:text-display-lg text-light-on-surface dark:text-dark-on-surface">
          AI Outfit Studio
        </h1>
        <p className="font-body text-body-lg text-light-on-surface-variant dark:text-dark-on-surface-variant">
          Generate tailored combinations exclusively from your {readyGarments.length} ready-to-wear garments.
        </p>
      </header>

      {/* Focused garment banner */}
      {focusedGarment && (
        <div className="flex items-center justify-between gap-gutter-md px-gutter-md py-gutter-sm rounded border border-light-secondary dark:border-dark-secondary bg-light-secondary-container/30 dark:bg-dark-secondary-container/20">
          <div className="flex items-center gap-gutter-sm min-w-0">
            <span className="material-symbols-outlined text-[18px] text-light-secondary dark:text-dark-secondary" aria-hidden="true">
              push_pin
            </span>
            <span className="font-body text-body-md truncate">
              Anchoring combinations around <strong>{focusedGarment.name}</strong> ({focusedGarment.color}).
            </span>
          </div>
          <button
            type="button"
            onClick={() => setFocusGarmentId(null)}
            className="font-label text-label-sm underline shrink-0"
          >
            Clear
          </button>
        </div>
      )}

      {/* Controls */}
      <section className="p-card-padding-md rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-gutter-md items-end">
        <label className="flex flex-col gap-gutter-xs">
          <span className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
            Occasion
          </span>
          <select
            value={occasion}
            onChange={(e) => setOccasion(e.target.value)}
            className="px-gutter-sm py-gutter-sm rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface font-body text-body-md"
          >
            <option>Business Casual</option>
            <option>Executive Meeting</option>
            <option>Gallery Opening</option>
            <option>Weekend Brunch</option>
            <option>Client Dinner</option>
          </select>
        </label>

        <label className="flex flex-col gap-gutter-xs">
          <span className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
            Preferred Style
          </span>
          <select
            value={style}
            onChange={(e) => setStyle(e.target.value)}
            className="px-gutter-sm py-gutter-sm rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface font-body text-body-md"
          >
            <option>Minimalist Tailored</option>
            <option>Architectural Tonal</option>
            <option>Relaxed Editorial</option>
            <option>Classic Monochromatic</option>
          </select>
        </label>

        <label className="flex flex-col gap-gutter-xs">
          <span className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
            Weather Forecast
          </span>
          <select
            value={weather}
            onChange={(e) => setWeather(e.target.value)}
            className="px-gutter-sm py-gutter-sm rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface font-body text-body-md"
          >
            <option>14°C · Overcast</option>
            <option>9°C · Crisp &amp; Windy</option>
            <option>16°C · Light Rain</option>
            <option>22°C · Sunny &amp; Mild</option>
          </select>
        </label>

        <label className="flex flex-col gap-gutter-xs">
          <span className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
            Anchor Color
          </span>
          <select
            value={anchorColor}
            onChange={(e) => setAnchorColor(e.target.value)}
            className="px-gutter-sm py-gutter-sm rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface font-body text-body-md"
          >
            <option>Any Neutral</option>
            <option>Navy</option>
            <option>Camel</option>
            <option>Ivory &amp; White</option>
            <option>Charcoal &amp; Black</option>
          </select>
        </label>

        <button
          type="button"
          disabled={generating}
          onClick={() => void handleGenerate()}
          className="inline-flex items-center justify-center gap-gutter-xs px-gutter-md py-gutter-sm rounded bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-lg hover:opacity-90 disabled:opacity-60 h-[42px] whitespace-nowrap"
        >
          <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
            auto_awesome
          </span>
          <span>{generating ? 'Generating…' : 'Generate Combinations'}</span>
        </button>
      </section>

      {error && (
        <div className="flex items-center gap-gutter-sm p-gutter-md rounded border border-light-error dark:border-dark-error bg-light-error/10 text-light-error dark:text-dark-error">
          <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
            error
          </span>
          <p className="font-body text-body-md">{error}</p>
        </div>
      )}

      {/* 3-col Outfit Combinations */}
      <section className="grid grid-cols-1 lg:grid-cols-3 gap-gutter-lg">
        {outfits.map((outfit, idx) => {
          const items = outfit.garmentIds
            .map((id) => garments.find((g) => g.id === id))
            .filter((g): g is NonNullable<typeof g> => Boolean(g));
          const displayItems = items.length > 0 ? items.slice(0, 4) : garments.slice(0, 4);

          return (
            <article
              key={`${outfit.title}-${idx}`}
              className="flex flex-col justify-between gap-gutter-md p-card-padding-md rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low"
            >
              <div className="flex flex-col gap-gutter-md">
                <div className="flex items-center justify-between gap-gutter-sm">
                  <span className="font-label text-label-sm uppercase tracking-wider text-light-secondary dark:text-dark-secondary">
                    {outfit.tier}
                  </span>
                  <span className="px-gutter-sm py-0.5 rounded-full bg-light-secondary-container dark:bg-dark-secondary-container text-light-on-secondary-container dark:text-dark-on-secondary-container font-mono text-mono-sm tabular-nums">
                    {outfit.score}% Match
                  </span>
                </div>

                <div>
                  <h2 className="font-headline text-headline-md text-light-on-surface dark:text-dark-on-surface">
                    {outfit.title}
                  </h2>
                  <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant mt-1">
                    {outfit.rationale}
                  </p>
                </div>

                <div className="grid grid-cols-2 gap-gutter-xs">
                  {displayItems.map((item) => (
                    <div
                      key={item.id}
                      className="flex flex-col gap-1"
                    >
                      <div className="aspect-[3/4] rounded overflow-hidden border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container dark:bg-dark-surface-container">
                        <SafeImage
                          src={item.imageUrl}
                          alt={item.name}
                          fallbackLabel={item.category}
                          className="w-full h-full object-cover"
                        />
                      </div>
                      <span className="font-label text-label-sm truncate">{item.name}</span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="flex flex-col gap-gutter-xs pt-gutter-sm border-t border-light-outline-variant dark:border-dark-outline-variant">
                {activeScheduleIdx === idx ? (
                  <div className="flex items-center gap-gutter-xs">
                    <select
                      value={scheduleDay}
                      onChange={(e) => setScheduleDay(Number(e.target.value))}
                      className="flex-1 px-gutter-sm py-1.5 rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface font-mono text-mono-sm"
                    >
                      {SCHEDULE_DAYS.map((d) => (
                        <option key={d.dayNumber} value={d.dayNumber}>
                          {d.label}
                        </option>
                      ))}
                    </select>
                    <button
                      type="button"
                      onClick={() => void handleSchedule(outfit)}
                      className="px-gutter-sm py-1.5 rounded bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-sm"
                    >
                      Save
                    </button>
                    <button
                      type="button"
                      onClick={() => setActiveScheduleIdx(null)}
                      className="px-gutter-xs py-1.5 font-label text-label-sm text-light-on-surface-variant"
                    >
                      Cancel
                    </button>
                  </div>
                ) : (
                  <div className="grid grid-cols-2 gap-gutter-sm">
                    <button
                      type="button"
                      onClick={() => void handleLogWear(outfit)}
                      className="px-gutter-md py-gutter-sm rounded bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-sm hover:opacity-90"
                    >
                      Log Wear Today
                    </button>
                    <button
                      type="button"
                      onClick={() => setActiveScheduleIdx(idx)}
                      className="px-gutter-md py-gutter-sm rounded border border-light-outline-variant dark:border-dark-outline-variant font-label text-label-sm hover:bg-light-surface-container dark:hover:bg-dark-surface-container"
                    >
                      Schedule
                    </button>
                  </div>
                )}
              </div>
            </article>
          );
        })}
      </section>

      <div className="flex justify-end">
        <button
          type="button"
          onClick={() => navigate('calendar')}
          className="font-label text-label-sm text-light-secondary dark:text-dark-secondary hover:underline"
        >
          View Scheduled Outfits in Calendar →
        </button>
      </div>
    </div>
  );
}
