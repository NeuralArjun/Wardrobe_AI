import { useMemo } from 'react';
import { SafeImage } from '../components/SafeImage';
import { useWardrobe } from '../context/WardrobeContext';
import { CATALOG_BASELINE, SEED_GARMENTS } from '../data/seed';
import type { GarmentCategory } from '../types/wardrobe';

const CATEGORY_LABELS: Record<GarmentCategory, string> = {
  outerwear: 'Outerwear',
  tops: 'Tops & Knitwear',
  bottoms: 'Bottoms & Denim',
  footwear: 'Footwear & Bags',
  dresses: 'Dresses',
  accessories: 'Accessories',
};

export function AnalyticsPage() {
  const { garments, wearLogs, totalCatalogPieces, isAuthenticated, navigate, setFocusGarmentId } =
    useWardrobe();

  const stats = useMemo(() => {
    const featuredValue = garments.reduce((acc, g) => acc + g.price, 0);
    const featuredWears = garments.reduce((acc, g) => acc + g.wears, 0);
    const totalValue = isAuthenticated
      ? featuredValue
      : Math.max(featuredValue, CATALOG_BASELINE.totalValue + (featuredValue - SEED_GARMENTS.reduce((a, b) => a + b.price, 0)));
    const avgCpw = isAuthenticated
      ? featuredWears > 0
        ? featuredValue / featuredWears
        : 0
      : CATALOG_BASELINE.avgCpw;
    const wornCount = isAuthenticated
      ? garments.filter((g) => g.wears > 0).length
      : Math.min(totalCatalogPieces, CATALOG_BASELINE.wornPieces + Math.max(0, garments.filter((g) => g.wears > 0).length - SEED_GARMENTS.filter((g) => g.wears > 0).length));
    const utilizationPct = totalCatalogPieces > 0 ? Math.round((wornCount / totalCatalogPieces) * 100) : 0;
    const totalOutfits = isAuthenticated ? wearLogs.length : CATALOG_BASELINE.recordedOutfits + Math.max(0, wearLogs.length - 2);

    return {
      totalValue,
      avgCpw,
      wornCount,
      utilizationPct,
      totalOutfits,
    };
  }, [garments, wearLogs, isAuthenticated, totalCatalogPieces]);

  const categoryBreakdown = useMemo(() => {
    const counts = new Map<GarmentCategory, { count: number; value: number; wears: number }>();
    for (const g of garments) {
      const prev = counts.get(g.category) ?? { count: 0, value: 0, wears: 0 };
      counts.set(g.category, {
        count: prev.count + 1,
        value: prev.value + g.price,
        wears: prev.wears + g.wears,
      });
    }
    const maxCount = Math.max(1, ...Array.from(counts.values()).map((c) => c.count));
    return Array.from(counts.entries())
      .map(([cat, data]) => ({
        category: cat,
        label: CATEGORY_LABELS[cat],
        ...data,
        barPct: Math.round((data.count / maxCount) * 100),
      }))
      .sort((a, b) => b.value - a.value);
  }, [garments]);

  const leaderboard = useMemo(() => {
    return [...garments]
      .map((g) => ({
        ...g,
        cpw: g.wears > 0 ? g.price / g.wears : g.price,
      }))
      .sort((a, b) => a.cpw - b.cpw);
  }, [garments]);

  const bestValue = leaderboard[0];
  const highestCpw = leaderboard[leaderboard.length - 1];

  return (
    <div className="max-w-[1280px] mx-auto flex flex-col gap-gutter-xl">
      <header className="flex flex-col gap-gutter-xs border-b border-light-outline-variant dark:border-dark-outline-variant pb-gutter-lg">
        <h1 className="font-headline text-display-sm md:text-display-lg text-light-on-surface dark:text-dark-on-surface">
          Analytics &amp; Cost Per Wear
        </h1>
        <p className="font-body text-body-lg text-light-on-surface-variant dark:text-dark-on-surface-variant">
          Live valuation, utilization rate, and garment return on wear across your {totalCatalogPieces}-piece catalog.
        </p>
      </header>

      {/* 4 KPI Cards */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-gutter-md">
        <div className="p-card-padding-md rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low flex flex-col gap-gutter-xs">
          <span className="font-label text-label-sm uppercase tracking-wider text-light-on-surface-variant dark:text-dark-on-surface-variant">
            Total Wardrobe Value
          </span>
          <span className="font-mono text-display-sm tabular-nums text-light-on-surface dark:text-dark-on-surface">
            ${stats.totalValue.toLocaleString()}
          </span>
          <span className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
            {totalCatalogPieces} tracked pieces
          </span>
        </div>

        <div className="p-card-padding-md rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low flex flex-col gap-gutter-xs">
          <span className="font-label text-label-sm uppercase tracking-wider text-light-on-surface-variant dark:text-dark-on-surface-variant">
            Average Cost / Wear
          </span>
          <span className="font-mono text-display-sm tabular-nums text-light-on-surface dark:text-dark-on-surface">
            ${stats.avgCpw.toFixed(2)}
          </span>
          <span className="font-body text-body-md text-light-success dark:text-dark-success">
            Healthy rotation efficiency
          </span>
        </div>

        <div className="p-card-padding-md rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low flex flex-col gap-gutter-xs">
          <span className="font-label text-label-sm uppercase tracking-wider text-light-on-surface-variant dark:text-dark-on-surface-variant">
            Utilization Rate
          </span>
          <span className="font-mono text-display-sm tabular-nums text-light-on-surface dark:text-dark-on-surface">
            {stats.utilizationPct}%
          </span>
          <span className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
            {stats.wornCount} of {totalCatalogPieces} pieces active
          </span>
        </div>

        <div className="p-card-padding-md rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low flex flex-col gap-gutter-xs">
          <span className="font-label text-label-sm uppercase tracking-wider text-light-on-surface-variant dark:text-dark-on-surface-variant">
            Recorded Outfits
          </span>
          <span className="font-mono text-display-sm tabular-nums text-light-on-surface dark:text-dark-on-surface">
            {stats.totalOutfits}
          </span>
          <span className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
            {wearLogs.length} logged recently
          </span>
        </div>
      </section>

      {/* Insights + Category Breakdown */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg">
        {/* Intelligent Insights */}
        <article className="lg:col-span-6 p-card-padding-md rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low flex flex-col gap-gutter-md">
          <h2 className="font-headline text-headline-md text-light-on-surface dark:text-dark-on-surface">
            Intelligent Wardrobe Insights
          </h2>

          <div className="flex flex-col divide-y divide-light-outline-variant dark:divide-dark-outline-variant">
            {bestValue && (
              <div className="flex items-start gap-gutter-md py-gutter-sm first:pt-0">
                <span className="material-symbols-outlined text-[20px] text-light-success dark:text-dark-success mt-0.5 shrink-0" aria-hidden="true">
                  trending_down
                </span>
                <div className="flex flex-col gap-0.5 min-w-0">
                  <span className="font-label text-label-lg">Best Value Workhorse</span>
                  <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    <strong>{bestValue.name}</strong> has reached{' '}
                    <span className="font-mono tabular-nums">${bestValue.cpw.toFixed(2)}/wear</span> across{' '}
                    <span className="font-mono tabular-nums">{bestValue.wears}</span> wears.
                  </p>
                </div>
              </div>
            )}

            {highestCpw && (
              <div className="flex items-start justify-between gap-gutter-md py-gutter-sm">
                <div className="flex items-start gap-gutter-md min-w-0">
                  <span className="material-symbols-outlined text-[20px] text-light-warning dark:text-dark-warning mt-0.5 shrink-0" aria-hidden="true">
                    schedule
                  </span>
                  <div className="flex flex-col gap-0.5 min-w-0">
                    <span className="font-label text-label-lg">Highest Opportunity Piece</span>
                    <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                      <strong>{highestCpw.name}</strong> sits at{' '}
                      <span className="font-mono tabular-nums">${highestCpw.cpw.toFixed(2)}/wear</span>. Styling it 4 more times drops it by 50%.
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setFocusGarmentId(highestCpw.id);
                    navigate('studio');
                  }}
                  className="font-label text-label-sm text-light-secondary dark:text-dark-secondary hover:underline shrink-0"
                >
                  Style →
                </button>
              </div>
            )}

            <div className="flex items-start gap-gutter-md py-gutter-sm last:pb-0">
              <span className="material-symbols-outlined text-[20px] text-light-secondary dark:text-dark-secondary mt-0.5 shrink-0" aria-hidden="true">
                palette
              </span>
              <div className="flex flex-col gap-0.5 min-w-0">
                <span className="font-label text-label-lg">Core Palette Discipline</span>
                <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  Neutral foundations (navy, chalk, charcoal, camel) anchor the majority of your combinations for effortless remixing.
                </p>
              </div>
            </div>
          </div>
        </article>

        {/* Category Breakdown */}
        <article className="lg:col-span-6 p-card-padding-md rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low flex flex-col gap-gutter-md">
          <h2 className="font-headline text-headline-md text-light-on-surface dark:text-dark-on-surface">
            Category Breakdown
          </h2>

          <div className="flex flex-col gap-gutter-md">
            {categoryBreakdown.map((row) => (
              <div key={row.category} className="flex flex-col gap-1.5">
                <div className="flex items-center justify-between gap-gutter-sm">
                  <span className="font-label text-label-lg">{row.label}</span>
                  <span className="font-mono text-mono-sm text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums">
                    {row.count} pcs · ${row.value.toLocaleString()} · {row.wears} wears
                  </span>
                </div>
                <div className="w-full h-2 rounded-full bg-light-surface-container-high dark:bg-dark-surface-container-high overflow-hidden">
                  <div
                    className="h-full bg-light-primary dark:bg-dark-primary transition-all duration-300"
                    style={{ width: `${row.barPct}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </article>
      </section>

      {/* CPW Leaderboard */}
      <section className="p-card-padding-md rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low flex flex-col gap-gutter-md">
        <div className="flex items-center justify-between">
          <h2 className="font-headline text-headline-md text-light-on-surface dark:text-dark-on-surface">
            Cost-Per-Wear Leaderboard
          </h2>
          <button
            type="button"
            onClick={() => navigate('wardrobe')}
            className="font-label text-label-sm text-light-secondary dark:text-dark-secondary hover:underline"
          >
            Inspect Wardrobe →
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-light-outline-variant dark:border-dark-outline-variant font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                <th className="py-gutter-sm pr-gutter-md">Garment</th>
                <th className="py-gutter-sm pr-gutter-md">Category</th>
                <th className="py-gutter-sm pr-gutter-md text-right">Price</th>
                <th className="py-gutter-sm pr-gutter-md text-right">Wears</th>
                <th className="py-gutter-sm text-right">Cost / Wear</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-light-outline-variant dark:divide-dark-outline-variant">
              {leaderboard.map((item) => (
                <tr key={item.id} className="hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container/60">
                  <td className="py-gutter-sm pr-gutter-md">
                    <div className="flex items-center gap-gutter-sm">
                      <SafeImage
                        src={item.imageUrl}
                        alt={item.name}
                        className="w-9 h-11 rounded object-cover border border-light-outline-variant dark:border-dark-outline-variant shrink-0"
                      />
                      <div className="min-w-0">
                        <p className="font-label text-label-lg truncate">{item.name}</p>
                        <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant truncate">
                          {item.brand || '—'}
                        </p>
                      </div>
                    </div>
                  </td>
                  <td className="py-gutter-sm pr-gutter-md font-body text-body-md capitalize text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    {item.category}
                  </td>
                  <td className="py-gutter-sm pr-gutter-md text-right font-mono text-mono-md tabular-nums">
                    ${item.price.toLocaleString()}
                  </td>
                  <td className="py-gutter-sm pr-gutter-md text-right font-mono text-mono-md tabular-nums">
                    {item.wears}
                  </td>
                  <td className="py-gutter-sm text-right font-mono text-mono-md tabular-nums font-medium">
                    ${item.cpw.toFixed(2)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
