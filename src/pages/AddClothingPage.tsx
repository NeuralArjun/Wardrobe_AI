import { useRef, useState, type ChangeEvent } from 'react';
import { SafeImage } from '../components/SafeImage';
import { useWardrobe } from '../context/WardrobeContext';
import { STITCH_IMAGES } from '../data/seed';
import type { GarmentCategory } from '../types/wardrobe';

interface VisionResult {
  name?: string;
  brand?: string;
  category?: GarmentCategory;
  subcategory?: string;
  color?: string;
  material?: string;
  season?: string;
  formality?: string;
  priceEstimate?: number;
  careNote?: string;
  duplicateIds?: string[];
  duplicateReason?: string;
  suggestedPairings?: string[];
}

export function AddClothingPage() {
  const { garments, addGarment, navigate, profile } = useWardrobe();

  const fileInputRef = useRef<HTMLInputElement>(null);
  const cameraInputRef = useRef<HTMLInputElement>(null);

  const [previewUrl, setPreviewUrl] = useState<string>(STITCH_IMAGES.navyBlazer);
  const [imageBase64, setImageBase64] = useState<string | null>(null);
  const [mimeType, setMimeType] = useState<string>('image/jpeg');
  const [isUploadedLocal, setIsUploadedLocal] = useState(false);

  const [name, setName] = useState('Navy Wool Blazer');
  const [brand, setBrand] = useState('Theory');
  const [category, setCategory] = useState<GarmentCategory>('outerwear');
  const [subcategory, setSubcategory] = useState('Single-Breasted Blazer');
  const [color, setColor] = useState('Navy');
  const [material, setMaterial] = useState('100% Virgin Wool');
  const [season, setSeason] = useState('All-Season');
  const [formality, setFormality] = useState('Smart Formal');
  const [price, setPrice] = useState('440');
  const [careNote, setCareNote] = useState('Steam between wears; dry clean seasonally.');

  const [analyzing, setAnalyzing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [duplicateIds, setDuplicateIds] = useState<string[]>(['navy-wool-blazer']);
  const [duplicateReason, setDuplicateReason] = useState<string>(
    'Similar silhouette and color detected against an existing piece in your wardrobe.'
  );
  const [pairings, setPairings] = useState<string[]>([
    'Poplin Dress Shirt',
    'Raw Selvedge Denim',
    'Espresso Loafers',
  ]);
  const [toast, setToast] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast(null), 3000);
  };

  const runVisionExtract = async (base64Data: string, mime: string) => {
    setAnalyzing(true);
    setError(null);
    try {
      const resp = await fetch('/api/ai/vision-extract', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          imageBase64: base64Data,
          mimeType: mime,
          existingGarments: garments.map((g) => ({
            id: g.id,
            name: g.name,
            category: g.category,
            color: g.color,
            brand: g.brand,
          })),
        }),
      });
      const json = (await resp.json()) as VisionResult & { error?: string };
      if (!resp.ok) {
        throw new Error(json.error || 'Vision extraction failed. Please try again.');
      }
      if (json.name) setName(json.name);
      if (json.brand) setBrand(json.brand);
      if (json.category) setCategory(json.category);
      if (json.subcategory) setSubcategory(json.subcategory);
      if (json.color) setColor(json.color);
      if (json.material) setMaterial(json.material);
      if (json.season) setSeason(json.season);
      if (json.formality) setFormality(json.formality);
      if (typeof json.priceEstimate === 'number' && json.priceEstimate > 0) {
        setPrice(String(Math.round(json.priceEstimate)));
      }
      if (json.careNote) setCareNote(json.careNote);
      setDuplicateIds(Array.isArray(json.duplicateIds) ? json.duplicateIds : []);
      setDuplicateReason(json.duplicateReason || '');
      setPairings(Array.isArray(json.suggestedPairings) ? json.suggestedPairings : []);
      showToast('AI Vision extraction completed.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to analyze image right now.');
    } finally {
      setAnalyzing(false);
    }
  };

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setError(null);
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = String(reader.result || '');
      setPreviewUrl(dataUrl);
      setIsUploadedLocal(true);
      const commaIdx = dataUrl.indexOf(',');
      const rawBase64 = commaIdx >= 0 ? dataUrl.slice(commaIdx + 1) : dataUrl;
      const detectedMime = file.type || 'image/jpeg';
      setImageBase64(rawBase64);
      setMimeType(detectedMime);
      if (profile.visionAutoTag) {
        void runVisionExtract(rawBase64, detectedMime);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleAnalyzeClick = () => {
    if (!imageBase64) {
      setError('Upload or capture a garment photo first to run AI Vision extraction.');
      return;
    }
    void runVisionExtract(imageBase64, mimeType);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setError('Please enter a garment name before saving.');
      return;
    }
    setSaving(true);
    setError(null);
    try {
      await addGarment({
        name: name.trim(),
        brand: brand.trim(),
        category,
        subcategory: subcategory.trim(),
        color: color.trim(),
        material: material.trim(),
        season,
        formality,
        price: Number(price) || 0,
        careNote,
        imageUrl: isUploadedLocal ? '' : previewUrl,
        localPreviewUrl: isUploadedLocal ? previewUrl : undefined,
      });
      showToast('Garment saved to your wardrobe.');
      window.setTimeout(() => navigate('wardrobe'), 700);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save garment.');
    } finally {
      setSaving(false);
    }
  };

  const matchedDuplicates = duplicateIds
    .map((id) => garments.find((g) => g.id === id))
    .filter((g): g is NonNullable<typeof g> => Boolean(g));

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
          Add Clothing
        </h1>
        <p className="font-body text-body-lg text-light-on-surface-variant dark:text-dark-on-surface-variant">
          Upload a photo to auto-extract garment attributes, fabric, care notes, and duplicate warnings.
        </p>
      </header>

      {error && (
        <div className="flex items-center gap-gutter-sm p-gutter-md rounded border border-light-error dark:border-dark-error bg-light-error/10 text-light-error dark:text-dark-error">
          <span className="material-symbols-outlined text-[20px] shrink-0" aria-hidden="true">
            error
          </span>
          <p className="font-body text-body-md">{error}</p>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-xl">
        {/* Left 5-col: Photo & Duplicate Detection */}
        <div className="lg:col-span-5 flex flex-col gap-gutter-lg">
          <div className="p-gutter-md rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low flex flex-col gap-gutter-md">
            <div className="relative aspect-[3/4] w-full overflow-hidden rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container dark:bg-dark-surface-container">
              <SafeImage
                src={previewUrl}
                alt={name || 'Garment preview'}
                fallbackIcon="add_a_photo"
                className="w-full h-full object-cover"
              />
              {analyzing && (
                <div className="absolute inset-0 bg-black/50 flex flex-col items-center justify-center gap-gutter-sm text-white">
                  <span className="material-symbols-outlined text-[32px] animate-spin" aria-hidden="true">
                    progress_activity
                  </span>
                  <span className="font-label text-label-sm">Analyzing garment…</span>
                </div>
              )}
            </div>

            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={handleFileChange}
            />
            <input
              ref={cameraInputRef}
              type="file"
              accept="image/*"
              capture="environment"
              className="hidden"
              onChange={handleFileChange}
            />

            <div className="grid grid-cols-2 gap-gutter-sm">
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex items-center justify-center gap-gutter-xs px-gutter-md py-gutter-sm rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container font-label text-label-sm hover:bg-light-surface-container"
              >
                <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                  upload
                </span>
                <span>Upload Photo</span>
              </button>
              <button
                type="button"
                onClick={() => cameraInputRef.current?.click()}
                className="inline-flex items-center justify-center gap-gutter-xs px-gutter-md py-gutter-sm rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container font-label text-label-sm hover:bg-light-surface-container"
              >
                <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                  photo_camera
                </span>
                <span>Take Photo</span>
              </button>
            </div>

            <button
              type="button"
              disabled={analyzing}
              onClick={handleAnalyzeClick}
              className="inline-flex items-center justify-center gap-gutter-xs w-full px-gutter-md py-gutter-sm rounded bg-light-secondary dark:bg-dark-secondary text-light-on-secondary dark:text-dark-on-secondary font-label text-label-lg hover:opacity-90 disabled:opacity-60"
            >
              <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                auto_awesome
              </span>
              <span>{analyzing ? 'Extracting Attributes…' : 'Analyze Photo with AI'}</span>
            </button>
          </div>

          {/* Duplicate Check */}
          {profile.duplicateDetection && matchedDuplicates.length > 0 && (
            <div className="p-gutter-md rounded-md border border-light-warning/40 bg-light-warning/10 flex flex-col gap-gutter-sm">
              <div className="flex items-center gap-gutter-xs text-light-warning dark:text-dark-warning">
                <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                  warning
                </span>
                <span className="font-label text-label-sm uppercase tracking-wider">
                  Duplicate Check
                </span>
              </div>
              <p className="font-body text-body-md text-light-on-surface dark:text-dark-on-surface">
                {duplicateReason || 'You already own similar items.'}
              </p>
              <div className="flex flex-col gap-gutter-xs">
                {matchedDuplicates.slice(0, 2).map((dup) => (
                  <div
                    key={dup.id}
                    className="flex items-center gap-gutter-sm p-gutter-xs rounded bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant"
                  >
                    <SafeImage
                      src={dup.imageUrl}
                      alt={dup.name}
                      className="w-10 h-12 rounded object-cover shrink-0"
                    />
                    <div className="min-w-0">
                      <p className="font-label text-label-sm truncate">{dup.name}</p>
                      <p className="font-mono text-mono-sm text-light-on-surface-variant dark:text-dark-on-surface-variant truncate">
                        {dup.brand} · {dup.color}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Right 7-col: AI Vision Extraction Form */}
        <form
          onSubmit={handleSave}
          className="lg:col-span-7 p-card-padding-lg rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low flex flex-col gap-gutter-lg"
        >
          <div className="flex items-center justify-between border-b border-light-outline-variant dark:border-dark-outline-variant pb-gutter-sm">
            <h2 className="font-headline text-headline-md text-light-on-surface dark:text-dark-on-surface">
              Garment Attributes
            </h2>
            <span className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Editable AI Vision Extraction
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-md">
            <label className="flex flex-col gap-gutter-xs sm:col-span-2">
              <span className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                Piece Name
              </span>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="px-gutter-md py-gutter-sm rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface text-light-on-surface dark:text-dark-on-surface font-body text-body-md"
              />
            </label>

            <label className="flex flex-col gap-gutter-xs">
              <span className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                Brand
              </span>
              <input
                type="text"
                value={brand}
                onChange={(e) => setBrand(e.target.value)}
                className="px-gutter-md py-gutter-sm rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface text-light-on-surface dark:text-dark-on-surface font-body text-body-md"
              />
            </label>

            <label className="flex flex-col gap-gutter-xs">
              <span className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                Category
              </span>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as GarmentCategory)}
                className="px-gutter-md py-gutter-sm rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface text-light-on-surface dark:text-dark-on-surface font-body text-body-md"
              >
                <option value="outerwear">Outerwear</option>
                <option value="tops">Tops</option>
                <option value="bottoms">Bottoms</option>
                <option value="footwear">Footwear</option>
                <option value="dresses">Dresses</option>
                <option value="accessories">Accessories</option>
              </select>
            </label>

            <label className="flex flex-col gap-gutter-xs">
              <span className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                Subcategory
              </span>
              <input
                type="text"
                value={subcategory}
                onChange={(e) => setSubcategory(e.target.value)}
                className="px-gutter-md py-gutter-sm rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface text-light-on-surface dark:text-dark-on-surface font-body text-body-md"
              />
            </label>

            <label className="flex flex-col gap-gutter-xs">
              <span className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                Primary Color
              </span>
              <input
                type="text"
                value={color}
                onChange={(e) => setColor(e.target.value)}
                className="px-gutter-md py-gutter-sm rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface text-light-on-surface dark:text-dark-on-surface font-body text-body-md"
              />
            </label>

            <label className="flex flex-col gap-gutter-xs">
              <span className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                Material / Fabric
              </span>
              <input
                type="text"
                value={material}
                onChange={(e) => setMaterial(e.target.value)}
                className="px-gutter-md py-gutter-sm rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface text-light-on-surface dark:text-dark-on-surface font-body text-body-md"
              />
            </label>

            <label className="flex flex-col gap-gutter-xs">
              <span className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                Season
              </span>
              <select
                value={season}
                onChange={(e) => setSeason(e.target.value)}
                className="px-gutter-md py-gutter-sm rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface text-light-on-surface dark:text-dark-on-surface font-body text-body-md"
              >
                <option value="All-Season">All-Season</option>
                <option value="Spring / Summer">Spring / Summer</option>
                <option value="Autumn / Winter">Autumn / Winter</option>
                <option value="Transitional">Transitional</option>
              </select>
            </label>

            <label className="flex flex-col gap-gutter-xs">
              <span className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                Formality
              </span>
              <select
                value={formality}
                onChange={(e) => setFormality(e.target.value)}
                className="px-gutter-md py-gutter-sm rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface text-light-on-surface dark:text-dark-on-surface font-body text-body-md"
              >
                <option value="Casual">Casual</option>
                <option value="Business Casual">Business Casual</option>
                <option value="Smart Formal">Smart Formal</option>
                <option value="Evening">Evening</option>
              </select>
            </label>

            <label className="flex flex-col gap-gutter-xs">
              <span className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                Purchase Price (USD)
              </span>
              <input
                type="number"
                min="0"
                step="1"
                value={price}
                onChange={(e) => setPrice(e.target.value)}
                className="px-gutter-md py-gutter-sm rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface text-light-on-surface dark:text-dark-on-surface font-mono text-mono-md tabular-nums"
              />
            </label>

            <label className="flex flex-col gap-gutter-xs sm:col-span-2">
              <span className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                Care Instructions
              </span>
              <textarea
                rows={2}
                value={careNote}
                onChange={(e) => setCareNote(e.target.value)}
                className="px-gutter-md py-gutter-sm rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface text-light-on-surface dark:text-dark-on-surface font-body text-body-md"
              />
            </label>
          </div>

          {pairings.length > 0 && (
            <div className="flex flex-col gap-gutter-xs">
              <span className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                AI Suggested Pairings
              </span>
              <div className="flex flex-wrap gap-gutter-xs">
                {pairings.map((p) => (
                  <span
                    key={p}
                    className="px-gutter-sm py-1 rounded-full bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant font-label text-label-sm"
                  >
                    {p}
                  </span>
                ))}
              </div>
            </div>
          )}

          <div className="flex items-center justify-end gap-gutter-sm pt-gutter-sm border-t border-light-outline-variant dark:border-dark-outline-variant">
            <button
              type="button"
              onClick={() => navigate('wardrobe')}
              className="px-gutter-md py-gutter-sm rounded border border-light-outline-variant dark:border-dark-outline-variant font-label text-label-lg"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-gutter-xs px-gutter-lg py-gutter-sm rounded bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-lg hover:opacity-90 disabled:opacity-60"
            >
              <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                check
              </span>
              <span>{saving ? 'Saving…' : 'Save to Wardrobe'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
