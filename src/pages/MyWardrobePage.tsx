import { useMemo, useState } from 'react';
import { SafeImage } from '../components/SafeImage';
import { useWardrobe } from '../context/WardrobeContext';
import type { CareStatus, Garment } from '../types/wardrobe';

type FilterTab = 'all' | 'outerwear' | 'tops' | 'bottoms' | 'footwear' | 'laundry';

const FILTER_TABS: { id: FilterTab; label: string }[] = [
  { id: 'all', label: 'All Pieces' },
  { id: 'outerwear', label: 'Outerwear' },
  { id: 'tops', label: 'Tops' },
  { id: 'bottoms', label: 'Bottoms' },
  { id: 'footwear', label: 'Footwear & Bags' },
  { id: 'laundry', label: 'In Care' },
];

const STATUS_META: Record<CareStatus, { label: string; badgeClass: string }> = {
  ready: {
    label: 'Ready',
    badgeClass:
      'bg-light-success/15 text-light-success dark:text-dark-success border border-light-success/30',
  },
  laundry: {
    label: 'In Laundry',
    badgeClass:
      'bg-light-secondary-container text-light-on-secondary-container dark:bg-dark-secondary-container dark:text-dark-on-secondary-container',
  },
  'dry-clean': {
    label: 'Dry Cleaning',
    badgeClass:
      'bg-light-warning/15 text-light-warning dark:text-dark-warning border border-light-warning/30',
  },
  ironing: {
    label: 'Needs Ironing',
    badgeClass:
      'bg-light-surface-container-high dark:bg-dark-surface-container-high text-light-on-surface dark:text-dark-on-surface border border-light-outline-variant dark:border-dark-outline-variant',
  },
};

export function MyWardrobePage() {
  const {
    garments,
    totalCatalogPieces,
    navigate,
    updateGarmentStatus,
    deleteGarment,
    logOutfitWear,
    setFocusGarmentId,
  } = useWardrobe();

  const [filter, setFilter] = useState<FilterTab>('all');
  const [search, setSearch] = useState('');
  const [selected, setSelected] = useState<Garment | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [busy, setBusy] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast(null), 2800);
  };

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return garments.filter((g) => {
      if (filter === 'laundry' && g.status === 'ready') return false;
      if (filter !== 'all' && filter !== 'laundry' && g.category !== filter) return false;
      if (!q) return true;
      return (
        g.name.toLowerCase().includes(q) ||
        g.brand.toLowerCase().includes(q) ||
        g.color.toLowerCase().includes(q) ||
        g.material.toLowerCase().includes(q) ||
        g.subcategory.toLowerCase().includes(q)
      );
    });
  }, [garments, filter, search]);

  const activeGarment = selected
    ? garments.find((g) => g.id === selected.id) ?? null
    : null;

  const formatCpw = (price: number, wears: number) =>
    wears > 0 ? `$${(price / wears).toFixed(2)}` : `$${price.toFixed(0)}`;

  const handleStatusChange = async (status: CareStatus) => {
    if (!activeGarment) return;
    setBusy(true);
    try {
      await updateGarmentStatus(activeGarment.id, status);
      showToast(`Updated status to ${STATUS_META[status].label}.`);
    } finally {
      setBusy(false);
    }
  };

  const handleLogSingleWear = async () => {
    if (!activeGarment) return;
    setBusy(true);
    try {
      await logOutfitWear(
        [activeGarment.id],
        `Solo Wear · ${activeGarment.name}`,
        'Logged from My Wardrobe',
        'Dec 19, 2026'
      );
      showToast(`Wear count incremented for ${activeGarment.name}.`);
    } finally {
      setBusy(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!activeGarment) return;
    setBusy(true);
    try {
      await deleteGarment(activeGarment.id);
      setSelected(null);
      setConfirmDelete(false);
      showToast('Removed garment from wardrobe.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="max-w-[1280px] mx-auto flex flex-col gap-gutter-xl">
      {toast && (
        <div
          role="status"
          className="fixed bottom-20 md:bottom-6 right-6 z-50 px-gutter-md py-gutter-sm rounded bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-sm shadow-sm"
        >
          {toast}
        </div>
      )}

      {/* Header */}
      <header className="flex flex-col gap-gutter-md md:flex-row md:items-end md:justify-between border-b border-light-outline-variant dark:border-dark-outline-variant pb-gutter-lg">
        <div className="flex flex-col gap-gutter-xs">
          <h1 className="font-headline text-display-sm md:text-display-lg text-light-on-surface dark:text-dark-on-surface">
            My Wardrobe
          </h1>
          <p className="font-body text-body-lg text-light-on-surface-variant dark:text-dark-on-surface-variant">
            {garments.length} featured pieces shown · {totalCatalogPieces} total in catalog.
          </p>
        </div>

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-gutter-sm">
          <div className="relative">
            <span
              className="material-symbols-outlined text-[18px] text-light-on-surface-variant dark:text-dark-on-surface-variant absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            >
              search
            </span>
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search piece, brand, color…"
              aria-label="Search wardrobe"
              className="w-full sm:w-64 pl-9 pr-3 py-gutter-sm rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container text-light-on-surface dark:text-dark-on-surface placeholder:text-light-on-surface-variant/70 font-body text-body-md focus:outline-none focus:border-light-primary dark:focus:border-dark-primary"
            />
          </div>
          <button
            type="button"
            onClick={() => navigate('add')}
            className="inline-flex items-center justify-center gap-gutter-xs px-gutter-md py-gutter-sm rounded bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-lg hover:opacity-90 whitespace-nowrap"
          >
            <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
              add
            </span>
            <span>Add Piece</span>
          </button>
        </div>
      </header>

      {/* Filter chips */}
      <div className="flex flex-wrap items-center gap-gutter-sm" role="tablist" aria-label="Category filters">
        {FILTER_TABS.map((tab) => {
          const active = filter === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setFilter(tab.id)}
              className={
                active
                  ? 'px-gutter-md py-gutter-xs rounded-full bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-sm transition-colors'
                  : 'px-gutter-md py-gutter-xs rounded-full border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface font-label text-label-sm transition-colors'
              }
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* Garment grid */}
      {filtered.length > 0 ? (
        <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-gutter-lg">
          {filtered.map((item) => {
            const meta = STATUS_META[item.status];
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setSelected(item);
                  setConfirmDelete(false);
                }}
                className="group flex flex-col rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low overflow-hidden text-left hover:border-light-primary dark:hover:border-dark-primary transition-colors"
              >
                <div className="relative aspect-[3/4] w-full overflow-hidden bg-light-surface-container dark:bg-dark-surface-container">
                  <SafeImage
                    src={item.imageUrl}
                    alt={item.name}
                    fallbackLabel={item.category}
                    className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-300"
                  />
                  {item.status !== 'ready' && (
                    <span
                      className={`absolute top-2.5 left-2.5 px-gutter-sm py-0.5 rounded-full font-label text-label-sm ${meta.badgeClass}`}
                    >
                      {meta.label}
                    </span>
                  )}
                </div>

                <div className="flex flex-col gap-gutter-xs p-gutter-md">
                  <div className="flex items-start justify-between gap-gutter-xs">
                    <h2 className="font-headline text-headline-sm text-light-on-surface dark:text-dark-on-surface leading-tight truncate">
                      {item.name}
                    </h2>
                  </div>
                  <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant truncate">
                    {item.brand || 'Unbranded'} · {item.color}
                  </p>
                  <div className="flex items-center justify-between pt-gutter-xs border-t border-light-outline-variant dark:border-dark-outline-variant mt-gutter-xs">
                    <span className="font-mono text-mono-sm text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums">
                      {item.wears} wears
                    </span>
                    <span className="font-mono text-mono-sm text-light-on-surface dark:text-dark-on-surface tabular-nums">
                      {formatCpw(item.price, item.wears)} / wear
                    </span>
                  </div>
                </div>
              </button>
            );
          })}
        </section>
      ) : (
        <div className="p-gutter-xl rounded-md border border-dashed border-light-outline-variant dark:border-dark-outline-variant text-center flex flex-col items-center gap-gutter-md">
          <span className="material-symbols-outlined text-[36px] text-light-on-surface-variant dark:text-dark-on-surface-variant opacity-60" aria-hidden="true">
            checkroom
          </span>
          <p className="font-body text-body-lg text-light-on-surface-variant dark:text-dark-on-surface-variant">
            No garments match this filter.
          </p>
          <button
            type="button"
            onClick={() => {
              setFilter('all');
              setSearch('');
            }}
            className="px-gutter-md py-gutter-xs rounded border border-light-outline-variant dark:border-dark-outline-variant font-label text-label-sm"
          >
            Reset Filters
          </button>
        </div>
      )}

      {/* Detail Modal */}
      {activeGarment && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="garment-detail-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-gutter-md"
          onClick={() => setSelected(null)}
        >
          <div
            className="w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low grid grid-cols-1 md:grid-cols-2"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="aspect-[3/4] md:aspect-auto bg-light-surface-container dark:bg-dark-surface-container">
              <SafeImage
                src={activeGarment.imageUrl}
                alt={activeGarment.name}
                fallbackLabel={activeGarment.category}
                className="w-full h-full object-cover"
              />
            </div>

            <div className="flex flex-col justify-between gap-gutter-md p-gutter-lg">
              <div className="flex flex-col gap-gutter-sm">
                <div className="flex items-start justify-between gap-gutter-sm">
                  <div>
                    <span className="font-label text-label-sm uppercase tracking-wider text-light-on-surface-variant dark:text-dark-on-surface-variant">
                      {activeGarment.category} · {activeGarment.subcategory || 'Garment'}
                    </span>
                    <h2
                      id="garment-detail-title"
                      className="font-headline text-headline-lg text-light-on-surface dark:text-dark-on-surface"
                    >
                      {activeGarment.name}
                    </h2>
                  </div>
                  <button
                    type="button"
                    aria-label="Close detail"
                    onClick={() => setSelected(null)}
                    className="p-1 rounded hover:bg-light-surface-container dark:hover:bg-dark-surface-container"
                  >
                    <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                      close
                    </span>
                  </button>
                </div>

                <dl className="grid grid-cols-2 gap-gutter-sm py-gutter-sm border-y border-light-outline-variant dark:border-dark-outline-variant">
                  <div>
                    <dt className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">Brand</dt>
                    <dd className="font-body text-body-md">{activeGarment.brand || '—'}</dd>
                  </div>
                  <div>
                    <dt className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">Color</dt>
                    <dd className="font-body text-body-md">{activeGarment.color || '—'}</dd>
                  </div>
                  <div>
                    <dt className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">Material</dt>
                    <dd className="font-body text-body-md">{activeGarment.material || '—'}</dd>
                  </div>
                  <div>
                    <dt className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">Season</dt>
                    <dd className="font-body text-body-md">{activeGarment.season}</dd>
                  </div>
                  <div>
                    <dt className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">Cost / Wear</dt>
                    <dd className="font-mono text-mono-md tabular-nums">
                      {formatCpw(activeGarment.price, activeGarment.wears)}
                    </dd>
                  </div>
                  <div>
                    <dt className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">Wears / Price</dt>
                    <dd className="font-mono text-mono-md tabular-nums">
                      {activeGarment.wears} · ${activeGarment.price}
                    </dd>
                  </div>
                </dl>

                <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  {activeGarment.careNote}
                </p>

                <div className="flex flex-col gap-gutter-xs">
                  <span className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    Care Status
                  </span>
                  <div className="flex flex-wrap gap-gutter-xs">
                    {(['ready', 'laundry', 'dry-clean', 'ironing'] as CareStatus[]).map((st) => (
                      <button
                        key={st}
                        type="button"
                        disabled={busy}
                        onClick={() => void handleStatusChange(st)}
                        className={
                          activeGarment.status === st
                            ? 'px-gutter-sm py-1 rounded bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-sm'
                            : 'px-gutter-sm py-1 rounded border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface-variant dark:text-dark-on-surface-variant font-label text-label-sm hover:border-light-primary'
                        }
                      >
                        {STATUS_META[st].label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div className="flex flex-col gap-gutter-sm pt-gutter-sm border-t border-light-outline-variant dark:border-dark-outline-variant">
                <div className="grid grid-cols-2 gap-gutter-sm">
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => void handleLogSingleWear()}
                    className="px-gutter-md py-gutter-sm rounded bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-sm hover:opacity-90"
                  >
                    Mark Worn (+1)
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setFocusGarmentId(activeGarment.id);
                      setSelected(null);
                      navigate('studio');
                    }}
                    className="px-gutter-md py-gutter-sm rounded border border-light-outline-variant dark:border-dark-outline-variant font-label text-label-sm hover:bg-light-surface-container dark:hover:bg-dark-surface-container"
                  >
                    Style in Studio
                  </button>
                </div>

                {!confirmDelete ? (
                  <button
                    type="button"
                    onClick={() => setConfirmDelete(true)}
                    className="font-label text-label-sm text-light-error dark:text-dark-error hover:underline self-start"
                  >
                    Remove Garment
                  </button>
                ) : (
                  <div className="flex items-center justify-between gap-gutter-sm p-gutter-sm rounded bg-light-error/10 border border-light-error/30">
                    <span className="font-label text-label-sm text-light-error dark:text-dark-error">
                      Delete this garment?
                    </span>
                    <div className="flex gap-gutter-sm">
                      <button
                        type="button"
                        onClick={() => setConfirmDelete(false)}
                        className="font-label text-label-sm text-light-on-surface-variant"
                      >
                        Cancel
                      </button>
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => void handleConfirmDelete()}
                        className="font-label text-label-sm text-light-error dark:text-dark-error underline"
                      >
                        Confirm
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
