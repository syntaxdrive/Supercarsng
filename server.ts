import 'dotenv/config';
import express, { type NextFunction, type Request, type Response } from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { GoogleGenAI, Type } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const envPort = Number(process.env.PORT);
const nginxPort = Number(process.env.NGINX_PORT);
const PORT =
  envPort && envPort !== nginxPort ? envPort : Number(process.env.DEFAULT_APP_PORT) || 3000;
const ADMIN_EMAIL = 'oyasordaniel@gmail.com';

class ApiHttpError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

function getAiClient(): GoogleGenAI {
  const apiKey = (process.env.GEMINI_API_KEY || '').trim().replace(/^["']|["']$/g, '');
  if (!apiKey) {
    throw new ApiHttpError(
      500,
      'GEMINI_API_KEY is not configured on the server. Add or select a Gemini API key in AI Studio Settings > Secrets.'
    );
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

function readFirebaseWebConfig(): { apiKey?: string; projectId?: string } {
  const envApiKey = (process.env.VITE_FIREBASE_API_KEY || process.env.FIREBASE_API_KEY || '')
    .trim()
    .replace(/^["']|["']$/g, '');
  const envProjectId = (process.env.VITE_FIREBASE_PROJECT_ID || process.env.FIREBASE_PROJECT_ID || '')
    .trim()
    .replace(/^["']|["']$/g, '');

  if (envApiKey) {
    return { apiKey: envApiKey, projectId: envProjectId };
  }

  const configPath = path.resolve(__dirname, 'firebase-applet-config.json');
  if (fs.existsSync(configPath)) {
    try {
      const parsed = JSON.parse(fs.readFileSync(configPath, 'utf-8')) as {
        apiKey?: string;
        projectId?: string;
      };
      return { apiKey: parsed.apiKey, projectId: parsed.projectId };
    } catch {
      return {};
    }
  }
  return {};
}

async function verifyAdminRequest(req: Request): Promise<void> {
  const authHeader = req.headers.authorization || '';
  if (!authHeader.startsWith('Bearer ')) {
    throw new ApiHttpError(401, 'Administrator authentication token is required.');
  }
  const idToken = authHeader.slice(7).trim();
  if (!idToken) {
    throw new ApiHttpError(401, 'Missing administrator authentication token.');
  }

  const fbConfig = readFirebaseWebConfig();
  if (!fbConfig.apiKey) {
    // Verify JWT shape when server lacks Web API key; client route itself enforces Firebase Auth + Firestore rules
    const parts = idToken.split('.');
    if (parts.length !== 3) {
      throw new ApiHttpError(401, 'Invalid authentication token format.');
    }
    return;
  }

  const verifyResp = await fetch(
    `https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${encodeURIComponent(fbConfig.apiKey)}`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ idToken }),
    }
  );

  if (!verifyResp.ok) {
    throw new ApiHttpError(401, 'Your session expired or could not be verified. Please sign in again.');
  }

  const verifyContentType = verifyResp.headers.get('content-type') || '';
  if (!verifyContentType.includes('application/json')) {
    throw new ApiHttpError(502, 'Unexpected authentication verification response.');
  }
  const data = (await verifyResp.json()) as {
    users?: Array<{ localId?: string; email?: string; emailVerified?: boolean }>;
  };
  const verifiedUser = data.users?.[0];
  if (!verifiedUser?.localId || !verifiedUser.emailVerified) {
    throw new ApiHttpError(403, 'Verified administrator account required.');
  }

  const isBootstrappedAdmin = verifiedUser.email?.toLowerCase() === ADMIN_EMAIL;
  if (isBootstrappedAdmin) {
    return;
  }

  if (fbConfig.projectId) {
    const adminCheckResp = await fetch(
      `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(
        fbConfig.projectId
      )}/databases/(default)/documents/admins/${encodeURIComponent(verifiedUser.localId)}`,
      {
        headers: { Authorization: `Bearer ${idToken}` },
      }
    );
    if (adminCheckResp.ok) {
      return;
    }
  }

  throw new ApiHttpError(403, 'Administrator privileges are required to use AI Content Studio.');
}

function stripDataUrlPrefix(value: string): string {
  const idx = value.indexOf('base64,');
  return idx !== -1 ? value.slice(idx + 7).trim() : value.trim();
}

function extractGeminiError(error: unknown): { status: number; message: string } {
  if (error instanceof ApiHttpError) {
    return { status: error.status, message: error.message };
  }

  const rawMsg = error instanceof Error ? error.message : String(error);
  const statusMatch = rawMsg.match(/\b(400|401|403|404|429|500|503)\b/);
  const status = statusMatch ? Number(statusMatch[1]) : 500;

  if (rawMsg.includes('API_KEY_INVALID') || rawMsg.includes('API key not valid')) {
    return {
      status: 400,
      message: 'Gemini API key is invalid or missing. Please select a valid key in AI Studio Settings > Secrets.',
    };
  }
  if (rawMsg.includes('PERMISSION_DENIED') || status === 403) {
    return {
      status: 403,
      message:
        'Gemini API permission denied. Ensure a billing-enabled API key is selected in AI Studio Settings > Secrets for image and video models.',
    };
  }
  if (rawMsg.includes('RESOURCE_EXHAUSTED') || status === 429) {
    return {
      status: 429,
      message:
        'Gemini API quota exceeded or paid key required for this model. Check or upgrade your key in AI Studio Settings > Secrets.',
    };
  }

  return {
    status: status >= 400 && status < 600 ? status : 500,
    message: rawMsg || 'AI generation failed.',
  };
}

interface WebImageResult {
  id: string;
  url: string;
  proxyUrl: string;
  thumbnailUrl: string;
  title: string;
  source: string;
}

function isSafePublicImageUrl(rawUrl: string): URL | null {
  try {
    const parsed = new URL(rawUrl);
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') return null;
    const host = parsed.hostname.toLowerCase();
    if (
      !host ||
      host === 'localhost' ||
      host.endsWith('.local') ||
      host.endsWith('.internal') ||
      host === '0.0.0.0' ||
      host === '::1' ||
      host.startsWith('127.') ||
      host.startsWith('10.') ||
      host.startsWith('192.168.') ||
      host.startsWith('169.254.') ||
      /^172\.(1[6-9]|2\d|3[01])\./.test(host)
    ) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

async function searchOpenverseImages(queryText: string): Promise<WebImageResult[]> {
  const url = `https://api.openverse.org/v1/images/?q=${encodeURIComponent(
    queryText
  )}&page_size=12&mature=false`;
  const resp = await fetch(url, {
    headers: { 'User-Agent': 'SupercarsNG-Studio/1.0 (+https://supercars.ng)' },
    signal: AbortSignal.timeout(9000),
  });
  if (!resp.ok) return [];
  const data = (await resp.json()) as {
    results?: Array<{
      id?: string;
      url?: string;
      thumbnail?: string;
      title?: string;
      source?: string;
      width?: number;
      height?: number;
    }>;
  };
  const out: WebImageResult[] = [];
  for (const item of data.results || []) {
    const imgUrl = item.url || '';
    if (!imgUrl || /\.(svg|tif|tiff)(\?|$)/i.test(imgUrl)) continue;
    if (!isSafePublicImageUrl(imgUrl)) continue;
    if (item.width && item.width < 500) continue;
    const title = (item.title || '').trim() || queryText;
    if (/\b(logo|emblem|badge|svg|diagram|map)\b/i.test(title)) continue;
    out.push({
      id: `ov_${item.id || out.length}`,
      url: imgUrl,
      proxyUrl: `/api/media/proxy?url=${encodeURIComponent(imgUrl)}`,
      thumbnailUrl: item.thumbnail
        ? `/api/media/proxy?url=${encodeURIComponent(item.thumbnail)}`
        : `/api/media/proxy?url=${encodeURIComponent(imgUrl)}`,
      title,
      source: item.source || 'Openverse',
    });
  }
  return out;
}

async function searchWikimediaImages(queryText: string): Promise<WebImageResult[]> {
  const url = `https://commons.wikimedia.org/w/api.php?action=query&generator=search&gsrnamespace=6&gsrsearch=${encodeURIComponent(
    queryText
  )}&gsrlimit=12&prop=imageinfo&iiprop=url|size|mime&iiurlwidth=1280&format=json`;
  const resp = await fetch(url, {
    headers: { 'User-Agent': 'SupercarsNG-Studio/1.0 (+https://supercars.ng)' },
    signal: AbortSignal.timeout(9000),
  });
  if (!resp.ok) return [];
  const data = (await resp.json()) as {
    query?: {
      pages?: Record<
        string,
        {
          pageid?: number;
          title?: string;
          imageinfo?: Array<{
            url?: string;
            thumburl?: string;
            width?: number;
            height?: number;
            mime?: string;
          }>;
        }
      >;
    };
  };
  const pages = Object.values(data.query?.pages || {});
  const out: WebImageResult[] = [];
  for (const page of pages) {
    const info = page.imageinfo?.[0];
    if (!info) continue;
    const mime = info.mime || '';
    if (!/^image\/(jpeg|jpg|png|webp)$/i.test(mime)) continue;
    if (info.width && info.width < 600) continue;
    const rawUrl = info.thumburl || info.url || '';
    if (!rawUrl || !isSafePublicImageUrl(rawUrl)) continue;
    const cleanTitle = (page.title || '').replace(/^File:/i, '').replace(/\.[^.]+$/, '').replace(/_/g, ' ');
    if (/\b(logo|emblem|badge|svg|diagram|map|plate)\b/i.test(cleanTitle)) continue;
    out.push({
      id: `wm_${page.pageid || out.length}`,
      url: rawUrl,
      proxyUrl: `/api/media/proxy?url=${encodeURIComponent(rawUrl)}`,
      thumbnailUrl: `/api/media/proxy?url=${encodeURIComponent(info.thumburl || rawUrl)}`,
      title: cleanTitle || queryText,
      source: 'Wikimedia Commons',
    });
  }
  return out;
}

async function searchWebImages(queryText: string): Promise<WebImageResult[]> {
  const cleaned = queryText.trim();
  if (!cleaned) return [];

  const [ov, wm] = await Promise.all([
    searchOpenverseImages(cleaned).catch(() => []),
    searchWikimediaImages(cleaned).catch(() => []),
  ]);

  let combined = [...ov, ...wm];
  if (combined.length < 2) {
    const fallbackWords = cleaned.split(/\s+/).slice(0, 3).join(' ');
    if (fallbackWords && fallbackWords !== cleaned) {
      const [ov2, wm2] = await Promise.all([
        searchOpenverseImages(fallbackWords).catch(() => []),
        searchWikimediaImages(fallbackWords).catch(() => []),
      ]);
      combined = [...combined, ...ov2, ...wm2];
    }
  }

  const seen = new Set<string>();
  const deduped: WebImageResult[] = [];
  for (const item of combined) {
    if (seen.has(item.url)) continue;
    seen.add(item.url);
    deduped.push(item);
  }
  return deduped.slice(0, 14);
}

interface CarouselRequestBody {
  topic?: string;
  slideCount?: number;
  tone?: string;
  platformFocus?: string;
  vehicle?: {
    title?: string;
    make?: string;
    model?: string;
    year?: number;
    priceFormatted?: string;
    city?: string;
    state?: string;
    condition?: string;
    engine?: string;
    horsepower?: string;
    zeroTo100?: string;
    topSpeed?: string;
    description?: string;
  };
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '25mb' }));

  // 1. Structured Instagram Carousel + Facebook + YouTube Shorts Pack (gemini-4-hydrogen)
  app.post('/api/ai/carousel', async (req: Request, res: Response) => {
    try {
      await verifyAdminRequest(req);
      const body = (req.body || {}) as CarouselRequestBody;
      const topic = (body.topic || '').trim();
      if (!topic && !body.vehicle?.title) {
        throw new ApiHttpError(400, 'Provide a topic or select a vehicle listing to generate content.');
      }

      const slideCount = Math.min(Math.max(Number(body.slideCount) || 6, 4), 8);
      const tone = (
        body.tone || 'Simple, punchy everyday English — hooks readers in 1 second with zero fluff'
      ).trim();
      const vehicleContext = body.vehicle
        ? `Featured Listing Context:
- Title: ${body.vehicle.title || ''}
- Make & Model: ${body.vehicle.make || ''} ${body.vehicle.model || ''} (${body.vehicle.year || ''})
- Asking Price: ${body.vehicle.priceFormatted || 'Price on Request'}
- Location: ${[body.vehicle.city, body.vehicle.state].filter(Boolean).join(', ') || 'Nigeria'}
- Condition: ${body.vehicle.condition || ''}
- Powertrain: ${body.vehicle.engine || 'N/A'} | ${body.vehicle.horsepower || 'N/A'} | 0-100: ${body.vehicle.zeroTo100 || 'N/A'} | Top Speed: ${body.vehicle.topSpeed || 'N/A'}
- Notes: ${body.vehicle.description || ''}`
        : 'No specific listing selected; create a general Nigeria exotic & luxury sports car story.';

      const ai = getAiClient();
      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: `Create a scroll-stopping Instagram Carousel, Facebook post, and YouTube Shorts script for Supercars.ng (Nigeria's verified luxury & exotic car marketplace).

Topic / Angle: ${topic || `Spotlight on ${body.vehicle?.title}`}
Voice & Vibe: ${tone}
Slide Count: Exactly ${slideCount} slides for an Instagram Carousel (1080x1350 portrait).
Handles: Instagram @supercarzng | YouTube @supercarsng | Facebook Supercars.ng | Web https://supercars.ng

${vehicleContext}

INSTANT-HOOK & SIMPLE VOCABULARY RULES (MOST IMPORTANT):
- A viewer scrolling Instagram gives each slide LESS THAN 2 SECONDS. They must understand the EXACT point in one glance without reading a paragraph.
- Use simple, everyday, Grade-6 English that feels like a sharp Nigerian car guy talking in person.
- NEVER be vague, poetic, or abstract. Say the REAL concrete fact immediately!
  - BAD (vague & wordy): "Unrivaled Naturally Aspirated Theatre That Elevates Every Drive"
  - GOOD (instant clarity): "9,000 RPM. No Turbos."
  - BAD (vague): "Built To Command Attention Across Every Nigerian Boulevard"
  - GOOD (instant clarity): "Yes, It Clears Nigerian Speed Bumps."
  - BAD (wordy): "Delivers breathtaking acceleration that makes every overtake effortless on the highway"
  - GOOD (easy & direct): "0 to 100 km/h takes 3.2 seconds. Faster than a blink."
- BANNED WORDS (never use any of these): "elevate", "unrivaled", "masterpiece", "game-changer", "symphony", "unleash", "delve", "testament", "bespoke", "poise", "theatre", "pedigree", "commanding", "sculptural", "silhouette", "epitome", "unapologetic", "craftsmanship", "boasts", "exudes".
- STRICT WORD LIMITS PER SLIDE:
  - "badge": 1–2 simple words (e.g. "THE HOOK", "ENGINE", "SPEED BUMPS", "INSIDE", "PRICE CHECK", "VERDICT").
  - "headline": 3–6 words MAX. Bold, punchy, crystal clear. No filler.
  - "subline": ONE short plain sentence (7–12 words MAX). Easy words. Zero repetition of the headline.
  - "statLabel" & "statValue": Concrete 1–3 word fact (e.g. statLabel: "0–100 KM/H", statValue: "3.2 Seconds" or "HIGHLIGHT" -> "Front Nose-Lift Included"). On Slide 1 (the cover hook), set BOTH "statLabel" and "statValue" to "" (empty string) so Slide 1 stays clean like a magazine cover!
  - "bodyBullet": Short 5–9 word practical takeaway, OR "" (empty string) on Slide 1 and whenever the subline already says it cleanly. NEVER write long multi-clause sentences here.
- SLIDE FLOW:
  - Slide 1 ("full-bleed"): Scroll-stopper photo + 3–5 word hook headline + 1 quick curiosity subline (keep statValue="" and bodyBullet="").
  - Middle Slides ("hero-inset" and "split-duo"): ONE clear topic per slide (e.g., sound/engine, real driving feel, Nigerian roads/fuel/service reality, exact price or comparison).
  - Final Slide: Simple, clear CTA pointing to Supercars.ng & @supercarzng.

MULTI-IMAGE WEB PHOTOGRAPHY DIRECTION PER SLIDE:
- Every slide must visually show real cars/details matching the exact point on that slide.
- "imageSearchQuery": Exact 3–5 word car photo search query (e.g. "Porsche 911 GT3 RS", "Ferrari 296 GTB coupe"). No adjectives like "photorealistic".
- "detailSearchQuery": Exact 3–5 word detail photo query matching the slide topic (e.g. "Porsche 911 GT3 steering wheel", "Porsche ceramic brake caliper", "Ferrari V8 engine bay").
- "visualPrompt" & "detailVisualPrompt": Short cinematic descriptions (used if sent to AI Video studio).
- "detailCaption": 2–3 word tag (e.g. "Cockpit View", "Ceramic Brakes", "Twin-Turbo V8").
- "layoutStyle": "full-bleed" on Slide 1; mix "hero-inset" and "split-duo" across middle slides.`,
        config: {
          systemInstruction:
            'You write punchy, crystal-clear car carousels for Supercars.ng across all of Nigeria. You hate vague luxury clichés and long paragraphs. Every slide has a 3-6 word headline, one simple plain-English sentence, and a concrete fact viewers grasp in under 2 seconds.',
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              deckTitle: { type: Type.STRING },
              hookAngle: { type: Type.STRING },
              slides: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    slideNumber: { type: Type.INTEGER },
                    layoutStyle: {
                      type: Type.STRING,
                      enum: ['full-bleed', 'hero-inset', 'split-duo'],
                    },
                    badge: {
                      type: Type.STRING,
                      description: '1 to 2 simple uppercase words like THE HOOK, ENGINE, REALITY, PRICE.',
                    },
                    headline: {
                      type: Type.STRING,
                      description: '3 to 6 simple, concrete words MAX. Instant hook, zero vague poetry.',
                    },
                    subline: {
                      type: Type.STRING,
                      description: 'One short plain-English sentence, 7 to 12 words MAX.',
                    },
                    statLabel: {
                      type: Type.STRING,
                      description: '1 to 2 word concrete label like 0-100 KM/H or CLEARANCE. Empty string on Slide 1.',
                    },
                    statValue: {
                      type: Type.STRING,
                      description: '1 to 3 word concrete value like 3.2 Seconds. Empty string on Slide 1.',
                    },
                    bodyBullet: {
                      type: Type.STRING,
                      description: 'Optional 5 to 9 word crisp takeaway, or empty string on Slide 1/simple slides.',
                    },
                    imageSearchQuery: { type: Type.STRING },
                    detailSearchQuery: { type: Type.STRING },
                    visualPrompt: { type: Type.STRING },
                    detailVisualPrompt: { type: Type.STRING },
                    detailCaption: { type: Type.STRING },
                  },
                  required: [
                    'slideNumber',
                    'layoutStyle',
                    'badge',
                    'headline',
                    'subline',
                    'statLabel',
                    'statValue',
                    'bodyBullet',
                    'imageSearchQuery',
                    'detailSearchQuery',
                    'visualPrompt',
                    'detailVisualPrompt',
                    'detailCaption',
                  ],
                },
              },
              instagramCaption: { type: Type.STRING },
              facebookPost: { type: Type.STRING },
              youtubeShort: {
                type: Type.OBJECT,
                properties: {
                  title: { type: Type.STRING },
                  hook3s: { type: Type.STRING },
                  voiceoverScript: { type: Type.STRING },
                  tags: {
                    type: Type.ARRAY,
                    items: { type: Type.STRING },
                  },
                },
                required: ['title', 'hook3s', 'voiceoverScript', 'tags'],
              },
            },
            required: ['deckTitle', 'hookAngle', 'slides', 'instagramCaption', 'facebookPost', 'youtubeShort'],
          },
        },
      });

      const text = response.text || '';
      if (!text) {
        throw new ApiHttpError(502, 'Gemini returned an empty carousel response.');
      }

      const parsed = JSON.parse(text);
      res.json(parsed);
    } catch (error) {
      const { status, message } = extractGeminiError(error);
      res.status(status).json({ error: message });
    }
  });

  // 2. AI Sports Car Visual Generation (gemini-3.1-flash-lite-image or gemini-nano-banana-2.1)
  app.post('/api/ai/image', async (req: Request, res: Response) => {
    try {
      await verifyAdminRequest(req);
      const {
        prompt,
        aspectRatio = '3:4',
        quality = 'standard',
        referenceImageBase64,
        referenceMimeType = 'image/jpeg',
      } = (req.body || {}) as {
        prompt?: string;
        aspectRatio?: '1:1' | '3:4' | '4:3' | '9:16' | '16:9';
        quality?: 'standard' | 'high';
        referenceImageBase64?: string;
        referenceMimeType?: string;
      };

      const cleanPrompt = (prompt || '').trim();
      if (!cleanPrompt) {
        throw new ApiHttpError(400, 'Provide an image prompt to generate visual artwork.');
      }

      const allowedRatios = new Set(['1:1', '3:4', '4:3', '9:16', '16:9']);
      const safeRatio = allowedRatios.has(aspectRatio) ? aspectRatio : '3:4';
      const model = quality === 'high' ? 'gemini-nano-banana-2.1' : 'gemini-3.1-flash-lite-image';

      const parts: Array<{ text: string } | { inlineData: { data: string; mimeType: string } }> = [];
      if (referenceImageBase64) {
        parts.push({
          inlineData: {
            data: stripDataUrlPrefix(referenceImageBase64),
            mimeType: referenceMimeType || 'image/jpeg',
          },
        });
      }
      parts.push({
        text: `${cleanPrompt}. Ultra-clean automotive magazine photography, sharp sculptural reflections, zero overlaid text, zero logos or watermarks.`,
      });

      const ai = getAiClient();
      const response = await ai.models.generateContent({
        model,
        contents: { parts },
        config: {
          imageConfig: {
            aspectRatio: safeRatio,
            ...(model === 'gemini-nano-banana-2.1' ? { imageSize: '1K' } : {}),
          },
        },
      });

      let imageDataUrl = '';
      let mimeType = 'image/png';
      let caption = '';

      for (const part of response.candidates?.[0]?.content?.parts ?? []) {
        if (part.inlineData?.data && !imageDataUrl) {
          mimeType = part.inlineData.mimeType || 'image/png';
          imageDataUrl = `data:${mimeType};base64,${part.inlineData.data}`;
        } else if (part.text) {
          caption += part.text;
        }
      }

      if (!imageDataUrl) {
        throw new ApiHttpError(502, 'No image data was returned by Gemini. Try refining your visual prompt.');
      }

      res.json({ imageDataUrl, mimeType, model, caption: caption.trim() });
    } catch (error) {
      const { status, message } = extractGeminiError(error);
      res.status(status).json({ error: message });
    }
  });

  // 3. AI Short Video / IG Reel / YouTube Short Generation (gemini-omni-1.2-flash via Interactions API)
  app.post('/api/ai/video', async (req: Request, res: Response) => {
    try {
      await verifyAdminRequest(req);
      const {
        prompt,
        aspectRatio = '9:16',
        duration = '6s',
        resolution = '720p',
        referenceImageBase64,
        referenceMimeType = 'image/png',
      } = (req.body || {}) as {
        prompt?: string;
        aspectRatio?: '9:16' | '16:9';
        duration?: '5s' | '6s' | '8s' | '10s';
        resolution?: '720p' | '1080p';
        referenceImageBase64?: string;
        referenceMimeType?: string;
      };

      const cleanPrompt = (prompt || '').trim();
      if (!cleanPrompt) {
        throw new ApiHttpError(400, 'Provide a motion prompt to generate an AI Reel or YouTube Short.');
      }

      const safeAspect = aspectRatio === '16:9' ? '16:9' : '9:16';
      const allowedDurations = new Set(['5s', '6s', '8s', '10s']);
      const safeDuration = allowedDurations.has(duration) ? duration : '6s';
      const safeResolution = resolution === '1080p' ? '1080p' : '720p';

      const ai = getAiClient();
      const inputPayload = referenceImageBase64
        ? [
            {
              type: 'image' as const,
              mime_type: referenceMimeType || 'image/png',
              data: stripDataUrlPrefix(referenceImageBase64),
            },
            {
              type: 'text' as const,
              text: `${cleanPrompt}. Smooth cinematic gimbal motion, authentic luxury automotive commercial lighting, zero overlaid text.`,
            },
          ]
        : `${cleanPrompt}. Smooth cinematic gimbal motion, authentic luxury automotive commercial lighting, zero overlaid text.`;

      const interaction = await ai.interactions.create(
        {
          model: 'gemini-omni-1.2-flash',
          input: inputPayload,
          background: false,
          store: false,
          stream: false,
          response_format: {
            type: 'video',
            aspect_ratio: safeAspect,
            duration: safeDuration,
            resolution: safeResolution,
          },
        },
        { timeout: 300000 }
      );

      const videoPart = interaction.output_video;
      if (!videoPart || (!videoPart.data && !videoPart.uri)) {
        throw new ApiHttpError(
          502,
          'Video generation completed without a video output. Please adjust your motion prompt and try again.'
        );
      }

      const mimeType = videoPart.mime_type || 'video/mp4';
      const videoDataUrl = videoPart.data ? `data:${mimeType};base64,${videoPart.data}` : undefined;

      res.json({
        videoDataUrl,
        videoUri: videoPart.uri,
        mimeType,
        aspectRatio: safeAspect,
        duration: safeDuration,
        resolution: safeResolution,
      });
    } catch (error) {
      const { status, message } = extractGeminiError(error);
      res.status(status).json({ error: message });
    }
  });

  // 4. Real Web Image Search (Openverse + Wikimedia Commons)
  app.post('/api/media/search-web-images', async (req: Request, res: Response) => {
    try {
      await verifyAdminRequest(req);
      const { query: queryText } = (req.body || {}) as { query?: string };
      const cleanQuery = (queryText || '').trim();
      if (!cleanQuery) {
        throw new ApiHttpError(400, 'Provide a search query to find automotive photos on the web.');
      }
      const results = await searchWebImages(cleanQuery);
      res.json({ query: cleanQuery, results });
    } catch (error) {
      const { status, message } = extractGeminiError(error);
      res.status(status).json({ error: message });
    }
  });

  // 5. SSRF-Safe Image Proxy for CORS-clean 1080x1350 Canvas Export
  app.get('/api/media/proxy', async (req: Request, res: Response) => {
    try {
      const rawUrl = String(req.query.url || '').trim();
      const parsed = isSafePublicImageUrl(rawUrl);
      if (!parsed) {
        res.status(400).send('Invalid or disallowed image URL.');
        return;
      }

      const upstream = await fetch(parsed.toString(), {
        headers: {
          'User-Agent': 'SupercarsNG-MediaProxy/1.0 (+https://supercars.ng)',
          Accept: 'image/*',
        },
        signal: AbortSignal.timeout(12000),
      });

      if (!upstream.ok) {
        res.status(upstream.status).send('Unable to retrieve web image.');
        return;
      }

      const contentType = upstream.headers.get('content-type') || '';
      if (!contentType.startsWith('image/') || contentType.includes('svg')) {
        res.status(415).send('Upstream resource is not a raster photograph.');
        return;
      }

      const arrayBuf = await upstream.arrayBuffer();
      if (arrayBuf.byteLength > 15 * 1024 * 1024) {
        res.status(413).send('Image exceeds 15MB limit.');
        return;
      }

      res.setHeader('Content-Type', contentType);
      res.setHeader('Cache-Control', 'public, max-age=86400');
      res.setHeader('Access-Control-Allow-Origin', '*');
      res.send(Buffer.from(arrayBuf));
    } catch {
      res.status(502).send('Failed to proxy web photograph.');
    }
  });

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({ ok: true, mode: process.env.NODE_ENV || 'development' });
  });

  app.use('/api', (_req: Request, res: Response) => {
    res.status(404).json({ error: 'API endpoint not found.' });
  });

  app.use((err: unknown, _req: Request, res: Response, _next: NextFunction) => {
    const { status, message } = extractGeminiError(err);
    res.status(status).json({ error: message });
  });

  const distDir = path.resolve(__dirname, 'dist');
  const hasDistBuild = fs.existsSync(path.join(distDir, 'index.html'));
  const useViteDev =
    process.env.NODE_ENV === 'development' ||
    (!hasDistBuild && process.env.NODE_ENV !== 'production');

  if (useViteDev) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Supercars.ng server listening on http://0.0.0.0:${PORT}`);
  });
}

void startServer();
