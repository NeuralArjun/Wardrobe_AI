import express from 'express';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const isProduction = process.env.NODE_ENV === 'production';

function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY is not configured in Settings > Secrets.');
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });
}

function parseJsonSafe<T>(text: string | undefined, fallbackMsg: string): T {
  if (!text || !text.trim()) {
    throw new Error(fallbackMsg);
  }
  const cleaned = text.trim().replace(/^```json\s*/i, '').replace(/```$/i, '').trim();
  return JSON.parse(cleaned) as T;
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '10mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok', hasGeminiKey: Boolean(process.env.GEMINI_API_KEY) });
  });

  // 1. AI Vision Extraction for Add Clothing
  app.post('/api/ai/vision-extract', async (req, res) => {
    try {
      const { imageBase64, mimeType, existingNames } = req.body as {
        imageBase64?: string;
        mimeType?: string;
        existingNames?: string[];
      };

      if (!imageBase64 || !mimeType) {
        return res.status(400).json({ error: 'Please upload a garment photo first.' });
      }

      const ai = getGeminiClient();
      const allowedList = Array.isArray(existingNames) ? existingNames.slice(0, 40).join(', ') : '';

      const interaction = await ai.interactions.create({
        model: 'gemini-helium',
        store: false,
        system_instruction:
          'You are an editorial luxury fashion archivist. Inspect the uploaded garment image and extract structured catalog metadata. Compare against the user wardrobe list for duplicate detection and suggest 3 matching pieces from their wardrobe.',
        input: [
          {
            type: 'image',
            mime_type: mimeType,
            data: imageBase64,
          },
          {
            type: 'text',
            text: `Analyze this garment photo. Existing wardrobe pieces: ${allowedList || 'None yet'}. Return strict JSON matching the requested schema.`,
          },
        ],
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: {
            type: 'object',
            properties: {
              name: { type: 'string' },
              category: {
                type: 'string',
                enum: ['outerwear', 'tops', 'bottoms', 'footwear', 'dresses', 'accessories'],
              },
              subcategory: { type: 'string' },
              color: { type: 'string' },
              material: { type: 'string' },
              brand: { type: 'string' },
              season: { type: 'string' },
              formality: { type: 'string' },
              estimatedPrice: { type: 'number' },
              confidence: { type: 'number' },
              duplicateSummary: { type: 'string' },
              hasDuplicate: { type: 'boolean' },
              suggestedPairings: {
                type: 'array',
                items: { type: 'string' },
              },
            },
            required: [
              'name',
              'category',
              'subcategory',
              'color',
              'material',
              'season',
              'formality',
              'confidence',
              'duplicateSummary',
              'hasDuplicate',
              'suggestedPairings',
            ],
          },
        },
      });

      const parsed = parseJsonSafe(interaction.output_text, 'Vision model returned empty output.');
      return res.json(parsed);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to analyze garment image.';
      console.error('[/api/ai/vision-extract]', message);
      return res.status(500).json({ error: message });
    }
  });

  // 2. AI Outfit Studio Combinations
  app.post('/api/ai/outfits', async (req, res) => {
    try {
      const { occasion, style, weather, anchorColor, garments } = req.body as {
        occasion?: string;
        style?: string;
        weather?: string;
        anchorColor?: string;
        garments?: Array<{ id: string; name: string; brand: string; category: string; color: string; status: string; wears: number }>;
      };

      const readyGarments = (garments || []).filter((g) => g.status === 'ready');
      if (readyGarments.length < 2) {
        return res.status(400).json({ error: 'Add at least 2 ready-to-wear garments to generate outfit combinations.' });
      }

      const ai = getGeminiClient();
      const catalog = readyGarments
        .slice(0, 40)
        .map((g) => `- id: ${g.id} | ${g.name} (${g.brand}) | ${g.category} | ${g.color} | ${g.wears} wears`)
        .join('\n');

      const interaction = await ai.interactions.create({
        model: 'gemini-helium',
        store: false,
        system_instruction:
          'You are a refined personal stylist for WARDROBE AI. Compose EXACTLY 3 distinct outfit combinations using ONLY garment IDs from the provided clean, ready-to-wear catalog. Favor underused pieces when appropriate. Keep rationale concise, calm, and editorial.',
        input: `Occasion: ${occasion || 'Business Meeting'}
Preferred Style: ${style || 'Smart Formal'}
Weather Forecast: ${weather || '18°C · Foggy Morning'}
Anchor Color: ${anchorColor || 'Navy & Neutrals'}

Available Ready-to-Wear Catalog:
${catalog}

Return 3 outfits labeled "Best Match", "Alternative Style", and "Creative Combination". Each outfit must list 2 to 4 exact garmentIds from the catalog.`,
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: {
            type: 'object',
            properties: {
              outfits: {
                type: 'array',
                items: {
                  type: 'object',
                  properties: {
                    tier: { type: 'string' },
                    score: { type: 'number' },
                    title: { type: 'string' },
                    rationale: { type: 'string' },
                    garmentIds: {
                      type: 'array',
                      items: { type: 'string' },
                    },
                  },
                  required: ['tier', 'score', 'title', 'rationale', 'garmentIds'],
                },
              },
            },
            required: ['outfits'],
          },
        },
      });

      const parsed = parseJsonSafe<{ outfits: unknown[] }>(interaction.output_text, 'Outfit studio returned empty output.');
      return res.json(parsed);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to generate outfit combinations.';
      console.error('[/api/ai/outfits]', message);
      return res.status(500).json({ error: message });
    }
  });

  // 3. Smart Shopping Assistant Evaluation
  app.post('/api/ai/evaluate-purchase', async (req, res) => {
    try {
      const { productName, brand, price, imageBase64, mimeType, garments } = req.body as {
        productName?: string;
        brand?: string;
        price?: number;
        imageBase64?: string;
        mimeType?: string;
        garments?: Array<{ id: string; name: string; brand: string; category: string; color: string; material: string }>;
      };

      const ai = getGeminiClient();
      const catalog = (garments || [])
        .slice(0, 40)
        .map((g) => `- id: ${g.id} | ${g.name} (${g.brand}) | ${g.category} | ${g.color} | ${g.material}`)
        .join('\n');

      const promptText = `Evaluate this prospective purchase against the user's existing wardrobe:
Product: ${productName || 'Unlabeled item'}
Brand: ${brand || 'Unknown'}
Price: $${Number(price) || 0}

Existing Wardrobe:
${catalog || 'Empty wardrobe'}

Return verdict ("Good Addition", "Consider Alternatives", or "Skip Duplicate"), matchPct (0-100), headline, summary, newCombos (integer), similarityPct (0-100), estimatedCpw (dollar value assuming 1 year of realistic wears), and up to 4 matchingGarmentIds from the existing wardrobe.`;

      const inputContent =
        imageBase64 && mimeType
          ? [
              { type: 'image' as const, mime_type: mimeType, data: imageBase64 },
              { type: 'text' as const, text: promptText },
            ]
          : promptText;

      const interaction = await ai.interactions.create({
        model: 'gemini-helium',
        store: false,
        system_instruction:
          'You are a candid, data-minded luxury wardrobe advisor. Prevent redundant purchases and highlight true wardrobe multipliers using concise editorial prose.',
        input: inputContent,
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: {
            type: 'object',
            properties: {
              productName: { type: 'string' },
              verdict: { type: 'string', enum: ['Good Addition', 'Consider Alternatives', 'Skip Duplicate'] },
              matchPct: { type: 'number' },
              headline: { type: 'string' },
              summary: { type: 'string' },
              newCombos: { type: 'number' },
              similarityPct: { type: 'number' },
              estimatedCpw: { type: 'number' },
              matchingGarmentIds: {
                type: 'array',
                items: { type: 'string' },
              },
            },
            required: [
              'productName',
              'verdict',
              'matchPct',
              'headline',
              'summary',
              'newCombos',
              'similarityPct',
              'estimatedCpw',
              'matchingGarmentIds',
            ],
          },
        },
      });

      const parsed = parseJsonSafe(interaction.output_text, 'Purchase evaluator returned empty output.');
      return res.json(parsed);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to evaluate purchase.';
      console.error('[/api/ai/evaluate-purchase]', message);
      return res.status(500).json({ error: message });
    }
  });

  // 4. Smart Travel Packing Capsule Optimizer
  app.post('/api/ai/optimize-packing', async (req, res) => {
    try {
      const { destination, duration, forecast, garments } = req.body as {
        destination?: string;
        duration?: string;
        forecast?: string;
        garments?: Array<{ id: string; name: string; category: string; color: string; status: string }>;
      };

      const readyGarments = (garments || []).filter((g) => g.status === 'ready');
      if (readyGarments.length < 3) {
        return res.status(400).json({ error: 'Add at least 3 ready-to-wear garments before optimizing a capsule.' });
      }

      const ai = getGeminiClient();
      const catalog = readyGarments
        .slice(0, 40)
        .map((g) => `- id: ${g.id} | ${g.name} | ${g.category} | ${g.color}`)
        .join('\n');

      const interaction = await ai.interactions.create({
        model: 'gemini-helium',
        store: false,
        system_instruction:
          'You are a minimalist carry-on packing strategist. Build a versatile, weather-appropriate capsule exclusively from the provided ready-to-wear garments and plan 5 non-repeating daily looks.',
        input: `Destination: ${destination || 'Tokyo, Japan'}
Duration: ${duration || 'Oct 14–19 · 5 Days'}
Forecast: ${forecast || '16°C · Light Rain'}

Ready-to-Wear Catalog:
${catalog}`,
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: {
            type: 'object',
            properties: {
              weightKg: { type: 'number' },
              selectedGarmentIds: {
                type: 'array',
                items: { type: 'string' },
              },
              itinerary: {
                type: 'array',
                items: {
                  type: 'object',
                  properties: {
                    day: { type: 'string' },
                    temp: { type: 'string' },
                    outfit: { type: 'string' },
                  },
                  required: ['day', 'temp', 'outfit'],
                },
              },
              note: { type: 'string' },
            },
            required: ['weightKg', 'selectedGarmentIds', 'itinerary', 'note'],
          },
        },
      });

      const parsed = parseJsonSafe(interaction.output_text, 'Packing optimizer returned empty output.');
      return res.json(parsed);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to optimize travel capsule.';
      console.error('[/api/ai/optimize-packing]', message);
      return res.status(500).json({ error: message });
    }
  });

  if (!isProduction) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`WARDROBE AI running on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
