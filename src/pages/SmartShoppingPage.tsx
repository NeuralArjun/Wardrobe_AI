import { useRef, useState, type ChangeEvent } from 'react';
import { SafeImage } from '../components/SafeImage';
import { useWardrobe } from '../context/WardrobeContext';
import { SEED_PURCHASE_EVAL, STITCH_IMAGES } from '../data/seed';
import type { PurchaseEvaluation } from '../types/wardrobe';

export function SmartShoppingPage() {
  const { garments, navigate } = useWardrobe();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [previewUrl, setPreviewUrl] = useState<string>(STITCH_IMAGES.suedeBoots);
  const [productName, setProductName] = useState<string>(SEED_PURCHASE_EVAL.productName);
  const [brand, setBrand] = useState<string>('Vince');
  const [price, setPrice] = useState<string>('425');
  const [evaluation, setEvaluation] = useState<PurchaseEvaluation>(SEED_PURCHASE_EVAL);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleUpload = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      setPreviewUrl(String(reader.result || ''));
    };
    reader.readAsDataURL(file);
  };

  const handleEvaluate = async () => {
    if (!productName.trim()) {
      setError('Enter a product name to evaluate.');
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const resp = await fetch('/api/ai/evaluate-purchase', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          productName: productName.trim(),
          brand: brand.trim(),
          price: Number(price) || 0,
          garments: garments.map((g) => ({
            id: g.id,
            name: g.name,
            brand: g.brand,
            category: g.category,
            color: g.color,
            material: g.material,
            price: g.price,
          })),
        }),
      });
      const json = (await resp.json()) as Partial<PurchaseEvaluation> & { error?: string };
      if (!resp.ok) {
        throw new Error(json.error || 'Could not evaluate purchase.');
      }
      setEvaluation({
        productName: productName.trim(),
        verdict: json.verdict ?? 'Good Addition',
        matchPct: typeof json.matchPct === 'number' ? json.matchPct : 85,
        headline: json.headline || 'Compatibility Check Complete',
        summary: json.summary || '',
        newCombos: typeof json.newCombos === 'number' ? json.newCombos : 0,
        similarityPct: typeof json.similarityPct === 'number' ? json.similarityPct : 0,
        estimatedCpw: typeof json.estimatedCpw === 'number' ? json.estimatedCpw : 0,
        matchingGarmentIds: Array.isArray(json.matchingGarmentIds) ? json.matchingGarmentIds : [],
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to evaluate purchase right now.');
    } finally {
      setLoading(false);
    }
  };

  const matchingGarments = evaluation.matchingGarmentIds
    .map((id) => garments.find((g) => g.id === id))
    .filter((g): g is NonNullable<typeof g> => Boolean(g));
  const displayMatches = matchingGarments.length > 0 ? matchingGarments.slice(0, 4) : garments.slice(0, 4);

  const verdictBadgeClass =
    evaluation.verdict === 'Good Addition'
      ? 'bg-light-success/15 text-light-success dark:text-dark-success border border-light-success/30'
      : evaluation.verdict === 'Skip Duplicate'
        ? 'bg-light-error/15 text-light-error dark:text-dark-error border border-light-error/30'
        : 'bg-light-warning/15 text-light-warning dark:text-dark-warning border border-light-warning/30';

  return (
    <div className="max-w-[1280px] mx-auto flex flex-col gap-gutter-xl">
      <header className="flex flex-col gap-gutter-xs border-b border-light-outline-variant dark:border-dark-outline-variant pb-gutter-lg">
        <h1 className="font-headline text-display-sm md:text-display-lg text-light-on-surface dark:text-dark-on-surface">
          Smart Shopping Assistant
        </h1>
        <p className="font-body text-body-lg text-light-on-surface-variant dark:text-dark-on-surface-variant">
          Score a prospective purchase against your existing closet before buying to avoid duplicates.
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

      <section className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-xl">
        {/* Left 5-col: Prospective item */}
        <div className="lg:col-span-5 flex flex-col gap-gutter-md p-card-padding-md rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low">
          <div className="aspect-[4/3] rounded overflow-hidden border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container dark:bg-dark-surface-container">
            <SafeImage
              src={previewUrl}
              alt={productName}
              fallbackIcon="shopping_bag"
              className="w-full h-full object-cover"
            />
          </div>

          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            className="hidden"
            onChange={handleUpload}
          />

          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center justify-center gap-gutter-xs px-gutter-md py-gutter-xs rounded border border-light-outline-variant dark:border-dark-outline-variant font-label text-label-sm hover:bg-light-surface-container"
          >
            <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
              upload
            </span>
            <span>Upload Product Photo</span>
          </button>

          <div className="flex flex-col gap-gutter-sm pt-gutter-xs">
            <label className="flex flex-col gap-1">
              <span className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                Product Name
              </span>
              <input
                type="text"
                value={productName}
                onChange={(e) => setProductName(e.target.value)}
                className="px-gutter-md py-gutter-sm rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface font-body text-body-md"
              />
            </label>

            <div className="grid grid-cols-2 gap-gutter-sm">
              <label className="flex flex-col gap-1">
                <span className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  Brand
                </span>
                <input
                  type="text"
                  value={brand}
                  onChange={(e) => setBrand(e.target.value)}
                  className="px-gutter-md py-gutter-sm rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface font-body text-body-md"
                />
              </label>

              <label className="flex flex-col gap-1">
                <span className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  Price (USD)
                </span>
                <input
                  type="number"
                  min="0"
                  value={price}
                  onChange={(e) => setPrice(e.target.value)}
                  className="px-gutter-md py-gutter-sm rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface font-mono text-mono-md tabular-nums"
                />
              </label>
            </div>
          </div>

          <button
            type="button"
            disabled={loading}
            onClick={() => void handleEvaluate()}
            className="inline-flex items-center justify-center gap-gutter-xs w-full px-gutter-md py-gutter-sm rounded bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-lg hover:opacity-90 disabled:opacity-60"
          >
            <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
              auto_awesome
            </span>
            <span>{loading ? 'Evaluating…' : 'Evaluate Purchase'}</span>
          </button>
        </div>

        {/* Right 7-col: Compatibility verdict + matches */}
        <div className="lg:col-span-7 flex flex-col gap-gutter-lg">
          <article className="p-card-padding-lg rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low flex flex-col gap-gutter-md">
            <div className="flex flex-wrap items-center justify-between gap-gutter-sm">
              <span className={`px-gutter-md py-1 rounded-full font-label text-label-sm ${verdictBadgeClass}`}>
                {evaluation.verdict}
              </span>
              <span className="font-mono text-headline-md tabular-nums text-light-on-surface dark:text-dark-on-surface">
                {evaluation.matchPct}% Wardrobe Fit
              </span>
            </div>

            <div>
              <h2 className="font-headline text-headline-lg text-light-on-surface dark:text-dark-on-surface">
                {evaluation.headline}
              </h2>
              <p className="font-body text-body-lg text-light-on-surface-variant dark:text-dark-on-surface-variant mt-1">
                {evaluation.summary}
              </p>
            </div>

            <div className="grid grid-cols-3 gap-gutter-md pt-gutter-md border-t border-light-outline-variant dark:border-dark-outline-variant">
              <div className="flex flex-col">
                <span className="font-mono text-headline-md tabular-nums">+{evaluation.newCombos}</span>
                <span className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  New Outfits
                </span>
              </div>
              <div className="flex flex-col">
                <span className="font-mono text-headline-md tabular-nums">{evaluation.similarityPct}%</span>
                <span className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  Closet Overlap
                </span>
              </div>
              <div className="flex flex-col">
                <span className="font-mono text-headline-md tabular-nums">
                  ${evaluation.estimatedCpw.toFixed(2)}
                </span>
                <span className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  Est. Cost / Wear
                </span>
              </div>
            </div>
          </article>

          <article className="p-card-padding-md rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low flex flex-col gap-gutter-md">
            <div className="flex items-center justify-between">
              <h3 className="font-headline text-headline-md text-light-on-surface dark:text-dark-on-surface">
                Matches Existing Wardrobe
              </h3>
              <button
                type="button"
                onClick={() => navigate('wardrobe')}
                className="font-label text-label-sm text-light-secondary dark:text-dark-secondary hover:underline"
              >
                View Closet →
              </button>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-gutter-md">
              {displayMatches.map((g) => (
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
                  <span className="font-mono text-mono-sm text-light-on-surface-variant dark:text-dark-on-surface-variant truncate">
                    {g.color}
                  </span>
                </div>
              ))}
            </div>
          </article>
        </div>
      </section>
    </div>
  );
}
