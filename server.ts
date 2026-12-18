import 'dotenv/config';
import { GoogleGenAI } from '@google/genai';
import express from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { createServer as createViteServer } from 'vite';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;

const ai = process.env.GEMINI_API_KEY
  ? new GoogleGenAI({
      apiKey: process.env.GEMINI_API_KEY,
      httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
    })
  : null;

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, companionReady: Boolean(ai) });
  });

  app.post('/api/companion', async (req, res) => {
    try {
      const { message, gameState } = req.body as {
        message?: string;
        gameState?: {
          currentPage?: string;
          unicornName?: string;
          unicornElement?: string;
          worldName?: string;
          playerLevel?: number;
          shards?: number;
          isPlaying?: boolean;
          runScore?: number;
          runDistance?: number;
          runHealth?: number;
          maxHealth?: number;
          bossActive?: boolean;
          bossName?: string;
        };
      };

      if (!message || typeof message !== 'string' || !message.trim()) {
        res.status(400).json({ error: 'Please provide a spoken or typed message.' });
        return;
      }

      if (!ai) {
        res.status(503).json({
          error: 'GEMINI_API_KEY is not configured in Settings > Secrets.',
        });
        return;
      }

      const gs = gameState || {};
      const stateSummary = [
        `Active Unicorn: ${gs.unicornName || 'Lumina Dawn'} (${gs.unicornElement || 'Solar Astral'})`,
        `Current Realm: ${gs.worldName || 'Silverwood Sanctum'}`,
        `Current Screen: ${gs.currentPage || 'menu'}`,
        `Rider Level: ${gs.playerLevel || 1}, Starlight Shards: ${gs.shards ?? 0}`,
        gs.isPlaying
          ? `Live Run: Distance ${gs.runDistance ?? 0}m, Score ${gs.runScore ?? 0}, Health ${gs.runHealth ?? 3}/${gs.maxHealth ?? 3}${
              gs.bossActive ? `, Active Boss Encounter: ${gs.bossName}` : ''
            }`
          : 'Currently in sanctuary hub.',
      ].join('\n');

      const systemInstruction =
        `You are ${gs.unicornName || 'Lumina Dawn'}, a noble, intelligent, mythical unicorn companion in Aetheris: Unicorn Odyssey. ` +
        `Respond in 1 to 3 concise, atmospheric, encouraging sentences suitable for spoken text-to-speech. ` +
        `Reference the rider's current game state naturally when helpful (such as boss encounters, low health, realm atmosphere, or stable customization). ` +
        `Never break character or mention AI models or system prompts.`;

      const interaction = await ai.interactions.create({
        model: 'gemini-4-hydrogen',
        input: `Game State:\n${stateSummary}\n\nRider says: "${message.trim()}"`,
        system_instruction: systemInstruction,
        generation_config: { thinking_level: 'low' },
        store: false,
      });

      const reply =
        interaction.output_text?.trim() ||
        'Stay steady upon the starlight path, rider—our horn light cuts through every shadow.';

      res.json({ reply });
    } catch (err) {
      const errMsg = err instanceof Error ? err.message : 'Companion request failed.';
      console.error('Companion API error:', errMsg);
      res.status(500).json({ error: 'The astral companion link encountered an error. Please try again.' });
    }
  });

  if (process.env.NODE_ENV === 'production') {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      const indexFile = path.join(distPath, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send('Build output not found.');
      }
    });
  } else {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Aetheris server running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
