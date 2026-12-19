import { useState } from 'react';
import { SafeImage } from '../components/SafeImage';
import { useWardrobe } from '../context/WardrobeContext';
import { CATALOG_BASELINE, SEED_GARMENTS, SEED_OUTFITS } from '../data/seed';

export function HomeDashboardPage() {
  const {
    profile,
    garments,
    wearLogs,
    navigate,
    logOutfitWear,
    setFocusGarmentId,
    totalCatalogPieces,
    isAuthenticated,
    cloudEmpty,
    syncingCloud,
    seedStarterWardrobeToCloud,
    cloudError,
    clearCloudError,
  } = useWardrobe();

  const [toast, setToast] = useState<string | null>(null);
  const [logging, setLogging] = useState(false);

  const firstName = (profile.displayName || 'Maya').trim().split(' ')[0];
  const cityShort = (profile.city || 'San Francisco').split(',')[0].trim();

  // Compute recommended outfit using real garments where available
  const defaultRec = SEED_OUTFITS[0];
  const recGarments = defaultRec.garmentIds
    .map((id) => garments.find((g) => g.id === id))
    .filter((g): g is NonNullable<typeof g> => Boolean(g));
  const displayRecGarments =
    recGarments.length >= 2 ? recGarments.slice(0, 4) : garments.slice(0, 4);

  const forgottenPiece =
    garments.find((g) => g.id === 'camel-cashmere-coat') ??
    [...garments].sort((a, b) => a.wears - b.wears)[0];

  const readyCount = isAuthenticated
    ? garments.filter((g) => g.status === 'ready').length
    : CATALOG_BASELINE.readyCount + (garments.filter((g) => g.status === 'ready').length - SEED_GARMENTS.filter((g) => g.status === 'ready').length);
  const laundryCount = isAuthenticated
    ? garments.filter((g) => g.status === 'laundry').length
    : Math.max(0, garments.filter((g) => g.status === 'laundry').length);
  const dryCleanCount = isAuthenticated
    ? garments.filter((g) => g.status === 'dry-clean').length
    : Math.max(0, garments.filter((g) => g.status === 'dry-clean').length);
  const ironingCount = garments.filter((g) => g.status === 'ironing').length;

  const wornCount = isAuthenticated
    ? garments.filter((g) => g.wears > 0).length
    : Math.min(totalCatalogPieces, CATALOG_BASELINE.wornPieces + Math.max(0, garments.filter((g) => g.wears > 0).length - SEED_GARMENTS.filter((g) => g.wears > 0).length));
  const utilizationPct =
    totalCatalogPieces > 0 ? Math.round((wornCount / totalCatalogPieces) * 100) : 0;

  const totalValue = garments.reduce((acc, g) => acc + g.price, 0);
  const totalWears = garments.reduce((acc, g) => acc + g.wears, 0);
  const avgCpw = isAuthenticated
    ? totalWears > 0
      ? totalValue / totalWears
      : 0
    : CATALOG_BASELINE.avgCpw;

  const showToast = (message: string) => {
    setToast(message);
    window.setTimeout(() => setToast(null), 3200);
  };

  const handleLogToday = async () => {
    if (displayRecGarments.length === 0) {
      navigate('add');
      return;
    }
    setLogging(true);
    try {
      await logOutfitWear(
        displayRecGarments.map((g) => g.id),
        `Daily Look · ${defaultRec.title}`,
        'Logged from Home Dashboard',
        'Dec 19, 2026'
      );
      showToast('Logged today’s outfit and updated wear counts.');
    } finally {
      setLogging(false);
    }
  };

  const handleStyleForgotten = () => {
    if (forgottenPiece) {
      setFocusGarmentId(forgottenPiece.id);
    }
    navigate('studio');
  };

  return (
    <div className="max-w-[1280px] mx-auto flex flex-col gap-gutter-xl">
      {/* Feedback Toast */}
      {toast && (
        <div
          role="status"
          className="fixed bottom-20 md:bottom-6 right-6 z-40 px-gutter-md py-gutter-sm rounded bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-sm border border-light-outline-variant dark:border-dark-outline-variant shadow-sm"
        >
          {toast}
        </div>
      )}

      {/* Cloud error alert */}
      {cloudError && (
        <div className="flex items-center justify-between gap-gutter-md p-gutter-md rounded border border-light-error dark:border-dark-error bg-light-error/10 text-light-error dark:text-dark-error">
          <div className="flex items-center gap-gutter-sm min-w-0">
            <span className="material-symbols-outlined text-[20px] shrink-0" aria-hidden="true">
              error
            </span>
            <p className="font-body text-body-md truncate">{cloudError}</p>
          </div>
          <button
            type="button"
            onClick={clearCloudError}
            className="font-label text-label-sm underline shrink-0"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Header */}
      <header className="flex flex-col gap-gutter-md md:flex-row md:items-end md:justify-between border-b border-light-outline-variant dark:border-dark-outline-variant pb-gutter-lg">
        <div className="flex flex-col gap-gutter-xs">
          <div className="flex flex-wrap items-center gap-gutter-sm">
            <span className="font-mono text-mono-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Saturday, December 19, 2026
            </span>
            <span className="inline-flex items-center gap-gutter-xs px-gutter-sm py-0.5 rounded-full bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant font-mono text-mono-sm text-light-on-surface dark:text-dark-on-surface">
              <span className="material-symbols-outlined text-[14px]" aria-hidden="true">
                partly_cloudy_day
              </span>
              14°C · Overcast · {cityShort}
            </span>
          </div>
          <h1 className="font-headline text-display-sm md:text-display-lg text-light-on-surface dark:text-dark-on-surface">
            Good morning, {firstName}.
          </h1>
          <p className="font-body text-body-lg text-light-on-surface-variant dark:text-dark-on-surface-variant">
            Curated intelligence for your {totalCatalogPieces}-piece wardrobe.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-gutter-sm shrink-0">
          <button
            type="button"
            onClick={() => navigate('add')}
            className="inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-sm rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-container dark:hover:bg-dark-surface-container-high font-label text-label-lg transition-colors whitespace-nowrap"
          >
            <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
              add_a_photo
            </span>
            <span>Add Piece</span>
          </button>
          <button
            type="button"
            onClick={handleLogToday}
            disabled={logging}
            className="inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-sm rounded bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary hover:opacity-90 disabled:opacity-60 font-label text-label-lg transition-opacity whitespace-nowrap"
          >
            <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
              check_circle
            </span>
            <span>{logging ? 'Logging…' : 'Log Today’s Outfit'}</span>
          </button>
        </div>
      </header>

      {/* Empty cloud starter banner */}
      {isAuthenticated && cloudEmpty && (
        <section className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-gutter-md p-gutter-lg rounded-md border border-light-secondary dark:border-dark-secondary bg-light-secondary-container/30 dark:bg-dark-secondary-container/20">
          <div className="flex flex-col gap-gutter-xs">
            <h2 className="font-headline text-headline-sm text-light-on-surface dark:text-dark-on-surface">
              Your cloud wardrobe is empty
            </h2>
            <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Start fresh by uploading your first garment, or load the 8-piece editorial starter collection into your vault.
            </p>
          </div>
          <div className="flex flex-wrap gap-gutter-sm shrink-0">
            <button
              type="button"
              disabled={syncingCloud}
              onClick={() => void seedStarterWardrobeToCloud()}
              className="px-gutter-md py-gutter-sm rounded bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-lg hover:opacity-90 disabled:opacity-60 whitespace-nowrap"
            >
              {syncingCloud ? 'Loading…' : 'Load starter wardrobe'}
            </button>
            <button
              type="button"
              onClick={() => navigate('add')}
              className="px-gutter-md py-gutter-sm rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container text-light-on-surface dark:text-dark-on-surface font-label text-label-lg whitespace-nowrap"
            >
              Add First Piece
            </button>
          </div>
        </section>
      )}

      {/* Primary Grid: Today's AI Recommendation + Insights Stack */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg">
        {/* 8-col Recommended Outfit */}
        <article className="lg:col-span-8 flex flex-col justify-between gap-gutter-lg p-card-padding-lg rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low">
          <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-gutter-sm">
            <div className="flex flex-col gap-gutter-xs">
              <div className="flex flex-wrap items-center gap-gutter-sm">
                <span className="font-label text-label-sm uppercase tracking-wider text-light-secondary dark:text-dark-secondary">
                  Today’s AI Recommended Outfit
                </span>
                <span className="inline-flex items-center px-gutter-sm py-0.5 rounded-full bg-light-secondary-container dark:bg-dark-secondary-container text-light-on-secondary-container dark:text-dark-on-secondary-container font-mono text-mono-sm tabular-nums">
                  {defaultRec.score}% Match
                </span>
              </div>
              <h2 className="font-headline text-headline-lg text-light-on-surface dark:text-dark-on-surface">
                {defaultRec.title}
              </h2>
              <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant max-w-2xl">
                {defaultRec.rationale} Styled for overcast 14°C weather in {cityShort}.
              </p>
            </div>
            <button
              type="button"
              onClick={() => navigate('studio')}
              className="inline-flex items-center gap-gutter-xs font-label text-label-lg text-light-secondary dark:text-dark-secondary hover:underline whitespace-nowrap shrink-0"
            >
              <span>Open Studio</span>
              <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                arrow_forward
              </span>
            </button>
          </div>

          {displayRecGarments.length > 0 ? (
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-gutter-md">
              {displayRecGarments.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => navigate('wardrobe')}
                  className="group flex flex-col gap-gutter-xs text-left"
                >
                  <div className="aspect-[3/4] w-full overflow-hidden rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container dark:bg-dark-surface-container">
                    <SafeImage
                      src={item.imageUrl}
                      alt={item.name}
                      fallbackLabel={item.category}
                      className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-300"
                    />
                  </div>
                  <span className="font-label text-label-sm text-light-on-surface dark:text-dark-on-surface truncate">
                    {item.name}
                  </span>
                  <span className="font-mono text-mono-sm text-light-on-surface-variant dark:text-dark-on-surface-variant truncate">
                    {item.brand} · {item.color}
                  </span>
                </button>
              ))}
            </div>
          ) : (
            <div className="p-gutter-xl rounded border border-dashed border-light-outline-variant dark:border-dark-outline-variant text-center">
              <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                Add garments to unlock personalized daily outfit recommendations.
              </p>
            </div>
          )}
        </article>

        {/* 4-col Snapshot Stack */}
        <div className="lg:col-span-4 flex flex-col gap-gutter-lg">
          {/* Utilization Snapshot */}
          <article className="flex flex-col gap-gutter-md p-card-padding-md rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low">
            <div className="flex items-center justify-between">
              <span className="font-label text-label-sm uppercase tracking-wider text-light-on-surface-variant dark:text-dark-on-surface-variant">
                Wardrobe Snapshot
              </span>
              <button
                type="button"
                onClick={() => navigate('analytics')}
                className="font-label text-label-sm text-light-secondary dark:text-dark-secondary hover:underline"
              >
                Analytics →
              </button>
            </div>

            <div className="grid grid-cols-2 gap-gutter-md">
              <div className="flex flex-col">
                <span className="font-mono text-display-sm tabular-nums text-light-on-surface dark:text-dark-on-surface">
                  {utilizationPct}%
                </span>
                <span className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  Utilization Rate
                </span>
              </div>
              <div className="flex flex-col">
                <span className="font-mono text-display-sm tabular-nums text-light-on-surface dark:text-dark-on-surface">
                  ${avgCpw.toFixed(2)}
                </span>
                <span className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  Avg Cost / Wear
                </span>
              </div>
            </div>

            <div className="flex flex-col gap-gutter-xs">
              <div className="w-full h-1.5 rounded-full bg-light-surface-container-high dark:bg-dark-surface-container-high overflow-hidden">
                <div
                  className="h-full bg-light-primary dark:bg-dark-primary transition-all duration-300"
                  style={{ width: `${Math.min(100, utilizationPct)}%` }}
                />
              </div>
              <span className="font-mono text-mono-sm tabular-nums text-light-on-surface-variant dark:text-dark-on-surface-variant">
                {wornCount} of {totalCatalogPieces} pieces worn this quarter
              </span>
            </div>
          </article>

          {/* Rediscover Forgotten Piece */}
          {forgottenPiece && (
            <article className="flex flex-col gap-gutter-md p-card-padding-md rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container">
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-gutter-xs font-label text-label-sm uppercase tracking-wider text-light-warning dark:text-dark-warning">
                  <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                    lightbulb
                  </span>
                  Rediscover Piece
                </span>
                <span className="font-mono text-mono-sm text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums">
                  {forgottenPiece.wears} wears
                </span>
              </div>

              <div className="flex items-center gap-gutter-md">
                <div className="w-16 h-20 rounded overflow-hidden border border-light-outline-variant dark:border-dark-outline-variant shrink-0">
                  <SafeImage
                    src={forgottenPiece.imageUrl}
                    alt={forgottenPiece.name}
                    fallbackLabel={forgottenPiece.category}
                    className="w-full h-full object-cover"
                  />
                </div>
                <div className="flex flex-col gap-gutter-xs min-w-0">
                  <h3 className="font-headline text-headline-sm text-light-on-surface dark:text-dark-on-surface truncate">
                    {forgottenPiece.name}
                  </h3>
                  <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    Last worn {forgottenPiece.lastWorn}. Ideal for today’s cool overcast forecast.
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={handleStyleForgotten}
                className="inline-flex items-center justify-center gap-gutter-xs w-full px-gutter-md py-gutter-sm rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low hover:bg-light-surface-container-high dark:hover:bg-dark-surface-container-high font-label text-label-lg text-light-on-surface dark:text-dark-on-surface transition-colors"
              >
                <span>Style This Piece</span>
                <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                  arrow_forward
                </span>
              </button>
            </article>
          )}
        </div>
      </section>

      {/* Secondary Grid: Wear Log + Care Status */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg">
        {/* 7-col Recent Wear Log */}
        <article className="lg:col-span-7 flex flex-col gap-gutter-md p-card-padding-md rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low">
          <div className="flex items-center justify-between">
            <h2 className="font-headline text-headline-md text-light-on-surface dark:text-dark-on-surface">
              Recent Wear Log
            </h2>
            <button
              type="button"
              onClick={() => navigate('calendar')}
              className="font-label text-label-sm text-light-secondary dark:text-dark-secondary hover:underline"
            >
              View Calendar →
            </button>
          </div>

          {wearLogs.length > 0 ? (
            <div className="flex flex-col divide-y divide-light-outline-variant dark:divide-dark-outline-variant">
              {wearLogs.slice(0, 4).map((log) => (
                <div
                  key={log.id}
                  className="flex items-center gap-gutter-md py-gutter-sm first:pt-0 last:pb-0"
                >
                  <div className="w-12 h-14 rounded overflow-hidden border border-light-outline-variant dark:border-dark-outline-variant shrink-0">
                    <SafeImage
                      src={log.thumbnailUrl}
                      alt={log.title}
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="font-label text-label-lg text-light-on-surface dark:text-dark-on-surface truncate">
                      {log.title}
                    </p>
                    <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant truncate">
                      {log.source}
                    </p>
                  </div>
                  <div className="flex flex-col items-end shrink-0">
                    <span className="font-mono text-mono-sm text-light-on-surface dark:text-dark-on-surface tabular-nums">
                      {log.dateLabel}
                    </span>
                    <span className="font-mono text-mono-sm text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums">
                      {log.itemCount} pcs
                    </span>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant py-gutter-md">
              No outfits logged yet. Click “Log Today’s Outfit” to start tracking cost-per-wear.
            </p>
          )}
        </article>

        {/* 5-col Care & Laundry Status */}
        <article className="lg:col-span-5 flex flex-col justify-between gap-gutter-md p-card-padding-md rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low">
          <div className="flex flex-col gap-gutter-md">
            <div className="flex items-center justify-between">
              <h2 className="font-headline text-headline-md text-light-on-surface dark:text-dark-on-surface">
                Care &amp; Laundry Status
              </h2>
              <button
                type="button"
                onClick={() => navigate('laundry')}
                className="font-label text-label-sm text-light-secondary dark:text-dark-secondary hover:underline"
              >
                Manage →
              </button>
            </div>

            <div className="grid grid-cols-2 gap-gutter-sm">
              <button
                type="button"
                onClick={() => navigate('wardrobe')}
                className="flex flex-col gap-gutter-xs p-gutter-md rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container hover:border-light-primary dark:hover:border-dark-primary text-left transition-colors"
              >
                <span className="font-mono text-headline-md tabular-nums text-light-success dark:text-dark-success">
                  {readyCount}
                </span>
                <span className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  Ready to Wear
                </span>
              </button>

              <button
                type="button"
                onClick={() => navigate('laundry')}
                className="flex flex-col gap-gutter-xs p-gutter-md rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container hover:border-light-primary dark:hover:border-dark-primary text-left transition-colors"
              >
                <span className="font-mono text-headline-md tabular-nums text-light-secondary dark:text-dark-secondary">
                  {laundryCount}
                </span>
                <span className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  In Laundry
                </span>
              </button>

              <button
                type="button"
                onClick={() => navigate('laundry')}
                className="flex flex-col gap-gutter-xs p-gutter-md rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container hover:border-light-primary dark:hover:border-dark-primary text-left transition-colors"
              >
                <span className="font-mono text-headline-md tabular-nums text-light-warning dark:text-dark-warning">
                  {dryCleanCount}
                </span>
                <span className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  Dry Cleaning
                </span>
              </button>

              <button
                type="button"
                onClick={() => navigate('laundry')}
                className="flex flex-col gap-gutter-xs p-gutter-md rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container hover:border-light-primary dark:hover:border-dark-primary text-left transition-colors"
              >
                <span className="font-mono text-headline-md tabular-nums text-light-on-surface dark:text-dark-on-surface">
                  {ironingCount}
                </span>
                <span className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  Needs Pressing
                </span>
              </button>
            </div>
          </div>

          <div className="flex items-center justify-between pt-gutter-sm border-t border-light-outline-variant dark:border-dark-outline-variant">
            <span className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Evaluating a new purchase?
            </span>
            <button
              type="button"
              onClick={() => navigate('shopping')}
              className="font-label text-label-sm text-light-secondary dark:text-dark-secondary hover:underline whitespace-nowrap"
            >
              Shopping Assistant →
            </button>
          </div>
        </article>
      </section>
    </div>
  );
}
