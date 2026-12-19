import { useState } from 'react';
import { SafeImage } from '../components/SafeImage';
import { useWardrobe } from '../context/WardrobeContext';
import type { CareStatus } from '../types/wardrobe';

type CareFilter = 'all' | 'laundry' | 'dry-clean' | 'ironing';

const CARE_FILTERS: { id: CareFilter; label: string }[] = [
  { id: 'all', label: 'All Care Items' },
  { id: 'laundry', label: 'In Laundry' },
  { id: 'dry-clean', label: 'Dry Cleaning' },
  { id: 'ironing', label: 'Ironing' },
];

const STATUS_BADGE: Record<Exclude<CareStatus, 'ready'>, { label: string; cls: string }> = {
  laundry: {
    label: 'In Laundry',
    cls: 'bg-light-secondary-container text-light-on-secondary-container dark:bg-dark-secondary-container dark:text-dark-on-secondary-container',
  },
  'dry-clean': {
    label: 'Dry Cleaning',
    cls: 'bg-light-warning/15 text-light-warning dark:text-dark-warning border border-light-warning/30',
  },
  ironing: {
    label: 'Needs Ironing',
    cls: 'bg-light-surface-container-high dark:bg-dark-surface-container-high text-light-on-surface dark:text-dark-on-surface border border-light-outline-variant dark:border-dark-outline-variant',
  },
};

export function LaundryManagerPage() {
  const { garments, updateGarmentStatus } = useWardrobe();
  const [filter, setFilter] = useState<CareFilter>('all');
  const [selectedReadyId, setSelectedReadyId] = useState<string>('');
  const [targetCareStatus, setTargetCareStatus] = useState<Exclude<CareStatus, 'ready'>>('laundry');
  const [toast, setToast] = useState<string | null>(null);

  const careItems = garments.filter((g) => g.status !== 'ready');
  const readyItems = garments.filter((g) => g.status === 'ready');

  const filtered = careItems.filter((g) => filter === 'all' || g.status === filter);

  const showToast = (msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast(null), 2800);
  };

  const handleMarkReady = async (id: string, name: string) => {
    await updateGarmentStatus(id, 'ready');
    showToast(`${name} returned to Ready to Wear.`);
  };

  const handleSendToCare = async () => {
    const id = selectedReadyId || readyItems[0]?.id;
    const item = readyItems.find((g) => g.id === id);
    if (!item) return;
    await updateGarmentStatus(item.id, targetCareStatus, `Moved to ${STATUS_BADGE[targetCareStatus].label}.`);
    setSelectedReadyId('');
    showToast(`${item.name} moved to ${STATUS_BADGE[targetCareStatus].label}.`);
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
          Laundry Manager
        </h1>
        <p className="font-body text-body-lg text-light-on-surface-variant dark:text-dark-on-surface-variant">
          {careItems.length} pieces currently in care · items in laundry are automatically excluded from AI outfit generation.
        </p>
      </header>

      {/* Filter Chips */}
      <div className="flex flex-wrap items-center gap-gutter-sm">
        {CARE_FILTERS.map((f) => {
          const active = filter === f.id;
          return (
            <button
              key={f.id}
              type="button"
              onClick={() => setFilter(f.id)}
              className={
                active
                  ? 'px-gutter-md py-gutter-xs rounded-full bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-sm'
                  : 'px-gutter-md py-gutter-xs rounded-full border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container text-light-on-surface-variant dark:text-dark-on-surface-variant font-label text-label-sm'
              }
            >
              {f.label}
            </button>
          );
        })}
      </div>

      {/* Care Cards */}
      {filtered.length > 0 ? (
        <section className="grid grid-cols-1 md:grid-cols-2 gap-gutter-lg">
          {filtered.map((item) => {
            const meta = STATUS_BADGE[item.status as Exclude<CareStatus, 'ready'>];
            return (
              <article
                key={item.id}
                className="flex gap-gutter-md p-card-padding-md rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low"
              >
                <div className="w-24 h-32 rounded overflow-hidden border border-light-outline-variant dark:border-dark-outline-variant shrink-0 bg-light-surface-container dark:bg-dark-surface-container">
                  <SafeImage
                    src={item.imageUrl}
                    alt={item.name}
                    fallbackLabel={item.category}
                    className="w-full h-full object-cover"
                  />
                </div>

                <div className="flex-1 flex flex-col justify-between gap-gutter-sm min-w-0">
                  <div className="flex flex-col gap-gutter-xs">
                    <div className="flex items-start justify-between gap-gutter-sm">
                      <span className={`px-gutter-sm py-0.5 rounded-full font-label text-label-sm ${meta.cls}`}>
                        {meta.label}
                      </span>
                      <span className="font-mono text-mono-sm text-light-on-surface-variant dark:text-dark-on-surface-variant shrink-0">
                        {item.lastWorn}
                      </span>
                    </div>

                    <h2 className="font-headline text-headline-md text-light-on-surface dark:text-dark-on-surface truncate">
                      {item.name}
                    </h2>
                    <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                      {item.careNote}
                    </p>
                  </div>

                  <div className="flex justify-end">
                    <button
                      type="button"
                      onClick={() => void handleMarkReady(item.id, item.name)}
                      className="inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-xs rounded bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-sm hover:opacity-90"
                    >
                      <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                        check
                      </span>
                      <span>Mark Ready</span>
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </section>
      ) : (
        <div className="p-gutter-xl rounded-md border border-dashed border-light-outline-variant dark:border-dark-outline-variant text-center">
          <p className="font-body text-body-lg text-light-on-surface-variant dark:text-dark-on-surface-variant">
            No garments in this care queue. Everything here is fresh and ready to wear.
          </p>
        </div>
      )}

      {/* Send Ready Item to Care */}
      {readyItems.length > 0 && (
        <section className="p-card-padding-md rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container flex flex-col sm:flex-row sm:items-end gap-gutter-md">
          <label className="flex-1 flex flex-col gap-gutter-xs">
            <span className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Send Ready Garment to Care
            </span>
            <select
              value={selectedReadyId || readyItems[0]?.id || ''}
              onChange={(e) => setSelectedReadyId(e.target.value)}
              className="px-gutter-md py-gutter-sm rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low font-body text-body-md"
            >
              {readyItems.map((g) => (
                <option key={g.id} value={g.id}>
                  {g.name} ({g.brand} · {g.color})
                </option>
              ))}
            </select>
          </label>

          <label className="flex flex-col gap-gutter-xs sm:w-48">
            <span className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Care Queue
            </span>
            <select
              value={targetCareStatus}
              onChange={(e) => setTargetCareStatus(e.target.value as Exclude<CareStatus, 'ready'>)}
              className="px-gutter-md py-gutter-sm rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low font-body text-body-md"
            >
              <option value="laundry">In Laundry</option>
              <option value="dry-clean">Dry Cleaning</option>
              <option value="ironing">Needs Ironing</option>
            </select>
          </label>

          <button
            type="button"
            onClick={() => void handleSendToCare()}
            className="px-gutter-md py-gutter-sm rounded border border-light-primary dark:border-dark-primary font-label text-label-lg hover:bg-light-primary hover:text-light-on-primary dark:hover:bg-dark-primary dark:hover:text-dark-on-primary transition-colors h-[42px] whitespace-nowrap"
          >
            Move to Care
          </button>
        </section>
      )}
    </div>
  );
}
