import express, { type Request, type Response } from 'express';
import dotenv from 'dotenv';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const DEFAULT_CHANNEL_ID = sanitizeChannelId(process.env.THINGSPEAK_CHANNEL_ID) || '3626919';
const THINGSPEAK_HOST = 'https://api.thingspeak.com';

// Server-side Read API Key storage (never exposed to browser responses or logs).
// Prefers THINGSPEAK_READ_API_KEY env secret; sessionReadApiKey acts as runtime fallback
// when configured from the Settings page during a demonstration session.
let sessionReadApiKey = '';

function sanitizeChannelId(raw: unknown): string | null {
  if (typeof raw !== 'string') return null;
  const trimmed = raw.trim();
  if (!/^\d{1,12}$/.test(trimmed)) return null;
  return trimmed;
}

function sanitizeResultsCount(raw: unknown): number {
  const num = Number(raw);
  if (!Number.isFinite(num)) return 20;
  return Math.max(1, Math.min(100, Math.floor(num)));
}

function isValidReadApiKey(raw: unknown): raw is string {
  if (typeof raw !== 'string') return false;
  const trimmed = raw.trim();
  // ThingSpeak API keys are typically 16 uppercase alphanumeric characters.
  // Allow 8-64 alphanumeric chars to stay compatible without accepting arbitrary URL chars.
  return /^[A-Za-z0-9]{8,64}$/.test(trimmed);
}

function getActiveReadApiKey(): { key: string; source: 'env' | 'session' | 'none' } {
  const envKey = (process.env.THINGSPEAK_READ_API_KEY || '').trim();
  if (envKey) {
    return { key: envKey, source: 'env' };
  }
  if (sessionReadApiKey) {
    return { key: sessionReadApiKey, source: 'session' };
  }
  return { key: '', source: 'none' };
}

function isSameOriginOrJsonHeader(req: Request): boolean {
  const customHeader = req.get('x-requested-with');
  if (customHeader === 'SmartCityIoT') return true;
  const origin = req.get('origin');
  const host = req.get('x-forwarded-host') || req.get('host');
  if (origin && host) {
    try {
      const originHost = new URL(origin).host;
      return originHost === host;
    } catch {
      return false;
    }
  }
  return false;
}

async function startServer() {
  const app = express();
  app.disable('x-powered-by');
  app.use(express.json({ limit: '16kb' }));

  // Basic security headers suitable for iframe embedding in preview environments
  app.use((_req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    next();
  });

  // Return safe key configuration status without ever exposing the actual key value
  app.get('/api/thingspeak/status', (_req: Request, res: Response) => {
    const active = getActiveReadApiKey();
    res.json({
      defaultChannelId: DEFAULT_CHANNEL_ID,
      hasReadApiKey: active.source !== 'none',
      keySource: active.source,
    });
  });

  // Securely set or clear a session-only Read API Key on the server
  app.post('/api/thingspeak/config', (req: Request, res: Response) => {
    if (!isSameOriginOrJsonHeader(req)) {
      res.status(403).json({
        error: 'Request origin check failed. Please submit settings from the dashboard.',
      });
      return;
    }

    const envKey = (process.env.THINGSPEAK_READ_API_KEY || '').trim();
    const { readApiKey, clear } = (req.body || {}) as {
      readApiKey?: unknown;
      clear?: unknown;
    };

    if (clear === true) {
      sessionReadApiKey = '';
      res.json({
        ok: true,
        hasReadApiKey: Boolean(envKey),
        keySource: envKey ? 'env' : 'none',
        message: envKey
          ? 'Session key cleared. Server environment Read API Key remains active.'
          : 'Session Read API Key cleared. Channel will be queried as public.',
      });
      return;
    }

    if (!isValidReadApiKey(readApiKey)) {
      res.status(400).json({
        error:
          'Invalid Read API Key format. ThingSpeak Read API Keys must contain 8 to 64 letters or digits only.',
      });
      return;
    }

    sessionReadApiKey = readApiKey.trim();
    res.json({
      ok: true,
      hasReadApiKey: true,
      keySource: envKey ? 'env' : 'session',
      message: envKey
        ? 'Note: A server environment key is currently set and takes precedence over the session key.'
        : 'Read API Key saved securely in server memory for this session.',
    });
  });

  // Strict server-side proxy for ThingSpeak feeds (allowlisted host & numeric channel ID only)
  app.get('/api/thingspeak/feeds', async (req: Request, res: Response) => {
    const requestedChannel = req.query.channelId;
    const channelId =
      requestedChannel !== undefined && String(requestedChannel).trim() !== ''
        ? sanitizeChannelId(String(requestedChannel))
        : DEFAULT_CHANNEL_ID;

    if (!channelId) {
      res.status(400).json({
        errorCode: 'INVALID_CHANNEL',
        message: 'Invalid ThingSpeak Channel ID. Please enter a numeric channel ID.',
      });
      return;
    }

    const results = sanitizeResultsCount(req.query.results);
    const active = getActiveReadApiKey();

    // Build allowlisted ThingSpeak API URL safely
    const targetUrl = new URL(`/channels/${channelId}/feeds.json`, THINGSPEAK_HOST);
    targetUrl.searchParams.set('results', String(results));
    if (active.key) {
      targetUrl.searchParams.set('api_key', active.key);
    }

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 10000);

    try {
      const upstream = await fetch(targetUrl.toString(), {
        method: 'GET',
        signal: controller.signal,
        headers: {
          Accept: 'application/json',
          'User-Agent': 'SmartCity-IoT-Dashboard/1.0',
        },
        cache: 'no-store',
      });

      const rawText = (await upstream.text()).trim();

      if (rawText === '-1') {
        res.status(upstream.status >= 400 ? upstream.status : 400).json({
          errorCode: active.source === 'none' ? 'PRIVATE_OR_UNAUTHORIZED' : 'INVALID_KEY_OR_CHANNEL',
          message:
            active.source === 'none'
              ? `ThingSpeak denied public read access to Channel ${channelId} (returned -1). If this channel is private, configure your Read API Key in Settings or make the channel public in ThingSpeak.`
              : `ThingSpeak rejected the request for Channel ${channelId} (returned -1). Verify the Channel ID and ensure you provided the Read API Key (not the Write API Key).`,
          channelId,
          hasReadApiKey: active.source !== 'none',
          keySource: active.source,
        });
        return;
      }

      if (!upstream.ok) {
        if (upstream.status === 429) {
          res.status(429).json({
            errorCode: 'RATE_LIMITED',
            message: 'ThingSpeak API rate limit reached. Waiting for next polling cycle.',
            channelId,
            hasReadApiKey: active.source !== 'none',
          });
          return;
        }
        if (upstream.status === 404) {
          res.status(404).json({
            errorCode: 'CHANNEL_NOT_FOUND',
            message: `ThingSpeak Channel ${channelId} was not found.`,
            channelId,
            hasReadApiKey: active.source !== 'none',
          });
          return;
        }
        res.status(502).json({
          errorCode: 'UPSTREAM_ERROR',
          message: `ThingSpeak API returned HTTP ${upstream.status}.`,
          channelId,
          hasReadApiKey: active.source !== 'none',
        });
        return;
      }

      let payload: unknown;
      try {
        payload = JSON.parse(rawText);
      } catch {
        res.status(502).json({
          errorCode: 'INVALID_RESPONSE',
          message: 'Received an unexpected non-JSON response from ThingSpeak.',
          channelId,
          hasReadApiKey: active.source !== 'none',
        });
        return;
      }

      const data = payload as {
        channel?: Record<string, unknown>;
        feeds?: Array<Record<string, unknown>>;
      };

      // Sanitize returned channel metadata (never expose private fields if any)
      const safeChannel = data.channel
        ? {
            id: data.channel.id,
            name: typeof data.channel.name === 'string' ? data.channel.name : `Channel ${channelId}`,
            description:
              typeof data.channel.description === 'string' ? data.channel.description : '',
            field1: typeof data.channel.field1 === 'string' ? data.channel.field1 : 'Distance (cm)',
            created_at:
              typeof data.channel.created_at === 'string' ? data.channel.created_at : null,
            updated_at:
              typeof data.channel.updated_at === 'string' ? data.channel.updated_at : null,
            last_entry_id:
              typeof data.channel.last_entry_id === 'number' ? data.channel.last_entry_id : null,
          }
        : null;

      const safeFeeds = Array.isArray(data.feeds)
        ? data.feeds.map((feed) => ({
            entry_id: Number(feed.entry_id) || 0,
            created_at: typeof feed.created_at === 'string' ? feed.created_at : '',
            field1:
              typeof feed.field1 === 'string' || typeof feed.field1 === 'number'
                ? String(feed.field1)
                : null,
          }))
        : [];

      res.setHeader('Cache-Control', 'no-store');
      res.json({
        channel: safeChannel,
        feeds: safeFeeds,
        meta: {
          fetchedAt: new Date().toISOString(),
          channelId,
          resultsRequested: results,
          hasReadApiKey: active.source !== 'none',
          keySource: active.source,
        },
      });
    } catch (err) {
      const isAbort = err instanceof Error && err.name === 'AbortError';
      res.status(isAbort ? 504 : 503).json({
        errorCode: isAbort ? 'TIMEOUT' : 'NETWORK_ERROR',
        message: isAbort
          ? 'Connection to ThingSpeak timed out after 10 seconds. Check internet connectivity.'
          : 'Unable to reach ThingSpeak cloud API. Please check your internet connection.',
        channelId,
        hasReadApiKey: active.source !== 'none',
        keySource: active.source,
      });
    } finally {
      clearTimeout(timeoutId);
    }
  });

  if (process.env.NODE_ENV === 'production') {
    const distDir = path.resolve(__dirname, 'dist');
    if (fs.existsSync(distDir)) {
      app.use(express.static(distDir));
      app.get('*', (_req, res) => {
        res.sendFile(path.join(distDir, 'index.html'));
      });
    }
  } else {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`SMART CITY IoT Server listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
