import { useEffect, useState } from 'react';
import { SafeImage } from '../components/SafeImage';
import { useWardrobe } from '../context/WardrobeContext';
import type { TripItineraryDay } from '../types/wardrobe';

export function SmartTravelPage() {
  const { trip, garments, toggleGarmentPacked, updateTripPlan } = useWardrobe();

  const [destination, setDestination] = useState(trip.destination);
  const [duration, setDuration] = useState(trip.duration);
  const [forecast, setForecast] = useState(trip.forecast);
  const [optimizing, setOptimizing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [note, setNote] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    setDestination(trip.destination);
    setDuration(trip.duration);
    setForecast(trip.forecast);
  }, [trip.id, trip.destination, trip.duration, trip.forecast]);

  const packedCount = garments.filter((g) => g.isPacked).length;
  const totalCount = garments.length;
  const packedPct = totalCount > 0 ? Math.round((packedCount / totalCount) * 100) : 0;

  const showToast = (msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast(null), 3000);
  };

  const handleOptimize = async () => {
    setOptimizing(true);
    setError(null);
    setNote(null);
    try {
      const resp = await fetch('/api/ai/optimize-packing', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          destination: destination.trim() || trip.destination,
          duration: duration.trim() || trip.duration,
          forecast: forecast.trim() || trip.forecast,
          garments: garments.map((g) => ({
            id: g.id,
            name: g.name,
            category: g.category,
            color: g.color,
            material: g.material,
            season: g.season,
          })),
        }),
      });
      const json = (await resp.json()) as {
        weightKg?: number;
        selectedGarmentIds?: string[];
        itinerary?: TripItineraryDay[];
        note?: string;
        error?: string;
      };
      if (!resp.ok) {
        throw new Error(json.error || 'Could not optimize travel capsule.');
      }

      await updateTripPlan({
        destination: destination.trim() || trip.destination,
        duration: duration.trim() || trip.duration,
        forecast: forecast.trim() || trip.forecast,
        weightKg: typeof json.weightKg === 'number' ? json.weightKg : trip.weightKg,
        itinerary: Array.isArray(json.itinerary) && json.itinerary.length > 0 ? json.itinerary : trip.itinerary,
        packedIds: Array.isArray(json.selectedGarmentIds) ? json.selectedGarmentIds : undefined,
      });
      if (json.note) setNote(json.note);
      showToast('Carry-on capsule optimized.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to optimize capsule right now.');
    } finally {
      setOptimizing(false);
    }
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
          <h1 className="font-headline text-display-sm md:text-display-lg text-light-on-surface dark:text-dark-on-surface">
            Smart Travel Packing
          </h1>
          <p className="font-body text-body-lg text-light-on-surface-variant dark:text-dark-on-surface-variant">
            Minimal carry-on capsule with weather-matched daily outfit planning.
          </p>
        </div>

        <button
          type="button"
          disabled={optimizing}
          onClick={() => void handleOptimize()}
          className="inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-sm rounded bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-lg hover:opacity-90 disabled:opacity-60 whitespace-nowrap self-start md:self-auto"
        >
          <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
            auto_awesome
          </span>
          <span>{optimizing ? 'Optimizing…' : 'Optimize Capsule'}</span>
        </button>
      </header>

      {error && (
        <div className="flex items-center gap-gutter-sm p-gutter-md rounded border border-light-error dark:border-dark-error bg-light-error/10 text-light-error dark:text-dark-error">
          <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
            error
          </span>
          <p className="font-body text-body-md">{error}</p>
        </div>
      )}

      {/* 4 Editable Trip Summary Tiles */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-gutter-md">
        <label className="p-card-padding-md rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low flex flex-col gap-1">
          <span className="font-label text-label-sm uppercase tracking-wider text-light-on-surface-variant dark:text-dark-on-surface-variant">
            Destination
          </span>
          <input
            type="text"
            value={destination}
            onChange={(e) => setDestination(e.target.value)}
            className="font-headline text-headline-sm bg-transparent border-b border-transparent focus:border-light-primary dark:focus:border-dark-primary focus:outline-none py-0.5"
          />
        </label>

        <label className="p-card-padding-md rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low flex flex-col gap-1">
          <span className="font-label text-label-sm uppercase tracking-wider text-light-on-surface-variant dark:text-dark-on-surface-variant">
            Duration
          </span>
          <input
            type="text"
            value={duration}
            onChange={(e) => setDuration(e.target.value)}
            className="font-mono text-mono-md bg-transparent border-b border-transparent focus:border-light-primary dark:focus:border-dark-primary focus:outline-none py-1"
          />
        </label>

        <label className="p-card-padding-md rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low flex flex-col gap-1">
          <span className="font-label text-label-sm uppercase tracking-wider text-light-on-surface-variant dark:text-dark-on-surface-variant">
            Forecast
          </span>
          <input
            type="text"
            value={forecast}
            onChange={(e) => setForecast(e.target.value)}
            className="font-mono text-mono-md bg-transparent border-b border-transparent focus:border-light-primary dark:focus:border-dark-primary focus:outline-none py-1"
          />
        </label>

        <div className="p-card-padding-md rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low flex flex-col justify-between gap-2">
          <div className="flex items-center justify-between">
            <span className="font-label text-label-sm uppercase tracking-wider text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Packed Progress
            </span>
            <span className="font-mono text-mono-sm tabular-nums text-light-on-surface-variant dark:text-dark-on-surface-variant">
              {trip.weightKg.toFixed(1)} kg
            </span>
          </div>
          <div className="flex items-center justify-between">
            <span className="font-mono text-headline-sm tabular-nums">
              {packedCount} / {totalCount}
            </span>
            <span className="font-mono text-mono-sm tabular-nums">{packedPct}%</span>
          </div>
          <div className="w-full h-1.5 rounded-full bg-light-surface-container-high dark:bg-dark-surface-container-high overflow-hidden">
            <div
              className="h-full bg-light-primary dark:bg-dark-primary transition-all duration-300"
              style={{ width: `${packedPct}%` }}
            />
          </div>
        </div>
      </section>

      {note && (
        <div className="p-gutter-md rounded border border-light-secondary/40 bg-light-secondary-container/25 font-body text-body-md">
          {note}
        </div>
      )}

      {/* Checklist + 5-day Itinerary */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg">
        {/* Left 7-col Capsule Checklist */}
        <article className="lg:col-span-7 p-card-padding-md rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low flex flex-col gap-gutter-md">
          <div className="flex items-center justify-between">
            <h2 className="font-headline text-headline-md text-light-on-surface dark:text-dark-on-surface">
              Carry-On Capsule Checklist
            </h2>
            <span className="font-mono text-mono-sm text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums">
              {packedCount} packed
            </span>
          </div>

          <div className="flex flex-col divide-y divide-light-outline-variant dark:divide-dark-outline-variant">
            {garments.map((item) => (
              <label
                key={item.id}
                className="flex items-center gap-gutter-md py-gutter-sm cursor-pointer hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container/60 px-gutter-xs rounded"
              >
                <input
                  type="checkbox"
                  checked={item.isPacked}
                  onChange={() => void toggleGarmentPacked(item.id)}
                  className="w-4 h-4 accent-[#121316] dark:accent-[#E4E2DE] shrink-0"
                />
                <SafeImage
                  src={item.imageUrl}
                  alt={item.name}
                  className="w-11 h-14 rounded object-cover border border-light-outline-variant dark:border-dark-outline-variant shrink-0"
                />
                <div className="flex-1 min-w-0">
                  <p className={`font-label text-label-lg truncate ${item.isPacked ? 'opacity-100' : 'opacity-75'}`}>
                    {item.name}
                  </p>
                  <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant truncate">
                    {item.brand || '—'} · {item.color} · {item.category}
                  </p>
                </div>
                <span className="font-mono text-mono-sm text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums shrink-0">
                  {item.plannedCount > 0 ? `${item.plannedCount}x planned` : item.season}
                </span>
              </label>
            ))}
          </div>
        </article>

        {/* Right 5-col 5-Day Itinerary */}
        <article className="lg:col-span-5 p-card-padding-md rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low flex flex-col gap-gutter-md">
          <h2 className="font-headline text-headline-md text-light-on-surface dark:text-dark-on-surface">
            5-Day Outfit Plan
          </h2>

          {trip.itinerary.length > 0 ? (
            <div className="flex flex-col divide-y divide-light-outline-variant dark:divide-dark-outline-variant">
              {trip.itinerary.map((day, i) => (
                <div key={`${day.day}-${i}`} className="py-gutter-sm first:pt-0 last:pb-0 flex flex-col gap-1">
                  <div className="flex items-center justify-between gap-gutter-sm">
                    <span className="font-label text-label-lg text-light-on-surface dark:text-dark-on-surface">
                      {day.day}
                    </span>
                    <span className="font-mono text-mono-sm text-light-secondary dark:text-dark-secondary shrink-0">
                      {day.temp}
                    </span>
                  </div>
                  <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    {day.outfit}
                  </p>
                </div>
              ))}
            </div>
          ) : (
            <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Click “Optimize Capsule” to build a tailored daily outfit plan for your trip.
            </p>
          )}
        </article>
      </section>
    </div>
  );
}
