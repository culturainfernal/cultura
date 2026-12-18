import express from 'express';
import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';
import { GoogleGenAI } from '@google/genai';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const DATA_DIR = path.resolve(__dirname, 'data');
const EVENTS_FILE = path.join(DATA_DIR, 'events.json');
const COBERTURAS_FILE = path.join(DATA_DIR, 'coberturas.json');
const NEWSLETTER_FILE = path.join(DATA_DIR, 'newsletter.json');
const WP_API_URL =
  'https://public-api.wordpress.com/rest/v1.1/sites/culturainfernal8.wordpress.com/posts/?number=24';
const YT_RSS_URL =
  'https://www.youtube.com/feeds/videos.xml?channel_id=UCgTtAiXzJrCgEGR-1vOI8rA';
const FIREBASE_CERTS_URL =
  'https://www.googleapis.com/robot/v1/metadata/x509/securetoken@system.gserviceaccount.com';

function loadFirebaseProjectId(): string {
  try {
    const cfgPath = path.resolve(__dirname, 'firebase-applet-config.json');
    if (fs.existsSync(cfgPath)) {
      const parsed = JSON.parse(fs.readFileSync(cfgPath, 'utf-8')) as { projectId?: string };
      if (parsed.projectId) return parsed.projectId;
    }
  } catch {
    // Fallback abajo
  }
  return process.env.FIREBASE_PROJECT_ID?.trim() || 'root-folio-zskhn';
}

const FIREBASE_PROJECT_ID = loadFirebaseProjectId();

function getAllowedAdminEmails(): Set<string> {
  const fromEnv = (process.env.ADMIN_EMAILS || '')
    .split(',')
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean);
  return new Set(['arteinfernalproducciones@gmail.com', ...fromEnv]);
}

let cachedFirebaseCerts: { certs: Record<string, string>; expiresAt: number } | null = null;

async function getFirebasePublicCerts(): Promise<Record<string, string>> {
  const now = Date.now();
  if (cachedFirebaseCerts && now < cachedFirebaseCerts.expiresAt) {
    return cachedFirebaseCerts.certs;
  }

  const res = await fetch(FIREBASE_CERTS_URL);
  if (!res.ok) {
    throw new Error('No se pudieron validar las llaves de acceso.');
  }

  const cacheControl = res.headers.get('cache-control') || '';
  const maxAgeMatch = cacheControl.match(/max-age=(\d+)/i);
  const ttlMs = maxAgeMatch?.[1] ? Number(maxAgeMatch[1]) * 1000 : 3600 * 1000;
  const certs = (await res.json()) as Record<string, string>;
  cachedFirebaseCerts = { certs, expiresAt: now + Math.max(ttlMs, 60_000) };
  return certs;
}

function base64UrlToBuffer(segment: string): Buffer {
  const normalized = segment.replace(/-/g, '+').replace(/_/g, '/');
  const padded = normalized + '='.repeat((4 - (normalized.length % 4)) % 4);
  return Buffer.from(padded, 'base64');
}

async function verifyCulturaInfernalAdmin(
  rawToken: string
): Promise<{ ok: true; email: string } | { ok: false; status: number; error: string }> {
  const token = rawToken.trim();
  if (!token) {
    return {
      ok: false,
      status: 401,
      error: 'Iniciá sesión en Redacción Cultura Infernal para realizar esta acción.',
    };
  }

  const parts = token.split('.');
  if (parts.length !== 3) {
    return { ok: false, status: 401, error: 'Sesión inválida.' };
  }

  try {
    const [headerB64, payloadB64, sigB64] = parts;
    const header = JSON.parse(base64UrlToBuffer(headerB64).toString('utf-8')) as {
      alg?: string;
      kid?: string;
    };
    const payload = JSON.parse(base64UrlToBuffer(payloadB64).toString('utf-8')) as {
      aud?: string;
      iss?: string;
      sub?: string;
      exp?: number;
      iat?: number;
      email?: string;
      email_verified?: boolean;
    };

    if (header.alg !== 'RS256' || !header.kid) {
      return { ok: false, status: 401, error: 'Credencial no reconocida.' };
    }

    const certs = await getFirebasePublicCerts();
    const certPem = certs[header.kid];
    if (!certPem) {
      return { ok: false, status: 401, error: 'Credencial expirada. Volvé a iniciar sesión.' };
    }

    const verifier = crypto.createVerify('RSA-SHA256');
    verifier.update(`${headerB64}.${payloadB64}`);
    verifier.end();
    const signatureValid = verifier.verify(certPem, base64UrlToBuffer(sigB64));
    if (!signatureValid) {
      return { ok: false, status: 401, error: 'Firma de sesión inválida.' };
    }

    const nowSec = Math.floor(Date.now() / 1000);
    if (
      payload.aud !== FIREBASE_PROJECT_ID ||
      payload.iss !== `https://securetoken.google.com/${FIREBASE_PROJECT_ID}` ||
      !payload.sub ||
      typeof payload.exp !== 'number' ||
      payload.exp <= nowSec ||
      typeof payload.iat !== 'number' ||
      payload.iat > nowSec + 300
    ) {
      return { ok: false, status: 401, error: 'Tu sesión venció. Volvé a ingresar.' };
    }

    const email = String(payload.email || '').trim().toLowerCase();
    if (!payload.email_verified || !email) {
      return { ok: false, status: 403, error: 'La cuenta debe tener correo verificado.' };
    }

    if (!getAllowedAdminEmails().has(email)) {
      return {
        ok: false,
        status: 403,
        error: 'Solo la redacción autorizada de Cultura Infernal puede subir notas o fotografías.',
      };
    }

    return { ok: true, email };
  } catch {
    return { ok: false, status: 401, error: 'No se pudo verificar la sesión editorial.' };
  }
}

function extractBearerOrAdminHeader(req: express.Request, preferAdminHeader = false): string {
  const adminHeader = String(req.headers['x-admin-token'] || '').trim();
  if (preferAdminHeader) return adminHeader;
  if (adminHeader) return adminHeader;
  const authHeader = String(req.headers.authorization || '');
  const match = authHeader.match(/^Bearer\s+(.+)$/i);
  return match?.[1]?.trim() || '';
}

interface StoredEvent {
  id: string;
  titulo: string;
  fecha: string;
  lugar: string;
  disciplina: 'Música' | 'Teatro' | 'Cine';
  genero_escala: string;
  resumen: string;
  imagen_url: string;
  video_url: string;
  link_info: string;
  destacado: boolean;
  createdAt: string;
  gmailMessageId?: string;
  source?: 'manual' | 'gmail_ai';
}

interface StoredCobertura {
  id: string;
  titulo: string;
  fecha: string;
  categoria: string;
  credito?: string;
  extracto: string;
  parrafos: string[];
  youtubeIds: string[];
  imagen_url: string;
  galeria_urls: string[];
  url: string;
  isCustomCoverage: true;
  spotifyUrl?: string;
  createdAt: string;
}

const DEFAULT_IMAGES_BY_DISCIPLINA: Record<'Música' | 'Teatro' | 'Cine', string> = {
  Música: '/src/assets/images/event_indie_rock_live_1797608564710.jpg',
  Teatro: '/src/assets/images/event_teatro_espejos_1797608564264.jpg',
  Cine: '/src/assets/images/event_cine_asiatico_1797608564776.jpg',
};

interface GmailPayloadPart {
  mimeType?: string;
  body?: { data?: string };
  parts?: GmailPayloadPart[];
}

interface GmailMessageResponse {
  id: string;
  snippet?: string;
  internalDate?: string;
  payload?: GmailPayloadPart & {
    headers?: Array<{ name?: string; value?: string }>;
  };
}

function decodeBase64Url(encoded?: string): string {
  if (!encoded) return '';
  try {
    const normalized = encoded.replace(/-/g, '+').replace(/_/g, '/');
    return Buffer.from(normalized, 'base64').toString('utf-8');
  } catch {
    return '';
  }
}

function getGmailHeader(
  headers: Array<{ name?: string; value?: string }> | undefined,
  name: string
): string {
  if (!headers) return '';
  const match = headers.find((h) => h.name?.toLowerCase() === name.toLowerCase());
  return match?.value?.trim() || '';
}

function extractEmailFlyerImage(html: string): string {
  const imgRegex = /<img[^>]+src=["'](https:\/\/[^"'\s>]+)["'][^>]*>/gi;
  let m: RegExpExecArray | null;
  while ((m = imgRegex.exec(html)) !== null) {
    const src = (m[1] || '').trim();
    if (!src) continue;
    if (/track|pixel|open|beacon|spacer|1x1|unsubscribe|favicon/i.test(src)) continue;
    if (/\.(jpg|jpeg|png|webp)(\?|$)/i.test(src) || /googleusercontent|wp-content|cloudinary|imgur|flyer/i.test(src)) {
      return src;
    }
  }
  return '';
}

function extractGmailBodyAndMedia(payload?: GmailPayloadPart): { text: string; imageUrl: string } {
  if (!payload) return { text: '', imageUrl: '' };
  const plainParts: string[] = [];
  const htmlDecodedParts: string[] = [];
  const rawHtmlParts: string[] = [];

  const walk = (part: GmailPayloadPart) => {
    if (part.mimeType === 'text/plain' && part.body?.data) {
      plainParts.push(decodeBase64Url(part.body.data));
    } else if (part.mimeType === 'text/html' && part.body?.data) {
      const rawHtml = decodeBase64Url(part.body.data);
      rawHtmlParts.push(rawHtml);
      htmlDecodedParts.push(decodeHtml(rawHtml));
    }
    if (Array.isArray(part.parts)) {
      for (const child of part.parts) {
        walk(child);
      }
    }
  };

  walk(payload);
  const combined = plainParts.join('\n').trim() || htmlDecodedParts.join('\n').trim();
  const cleanText = combined.replace(/\s+\n/g, '\n').replace(/\n{3,}/g, '\n\n').trim();
  const imageUrl = extractEmailFlyerImage(rawHtmlParts.join('\n'));
  return { text: cleanText, imageUrl };
}

interface AiEditorialVerdict {
  aprobado: boolean;
  motivo: string;
  titulo: string;
  fecha: string;
  lugar: string;
  disciplina: 'Música' | 'Teatro' | 'Cine';
  genero_escala: string;
  resumen: string;
  link_info: string;
  video_url: string;
}

const GACETILLA_SCHEMA = {
  type: 'object',
  properties: {
    aprobado: { type: 'boolean' },
    motivo: { type: 'string' },
    titulo: { type: 'string' },
    fecha: { type: 'string' },
    lugar: { type: 'string' },
    disciplina: { type: 'string', enum: ['Música', 'Teatro', 'Cine'] },
    genero_escala: { type: 'string' },
    resumen: { type: 'string' },
    link_info: { type: 'string' },
    video_url: { type: 'string' },
  },
  required: [
    'aprobado',
    'motivo',
    'titulo',
    'fecha',
    'lugar',
    'disciplina',
    'genero_escala',
    'resumen',
    'link_info',
    'video_url',
  ],
} as const;

async function evaluateEmailWithGemini(
  ai: GoogleGenAI,
  email: { subject: string; from: string; date: string; body: string }
): Promise<AiEditorialVerdict> {
  const todayIso = new Date().toISOString().slice(0, 10);
  const systemInstruction = `Sos la editora cultural senior de "Cultura Infernal", un medio cultural independiente de Buenos Aires / Latinoamérica enfocado en Música (indie, rock, pop, trap, emergentes, internacionales), Teatro independiente y Cine curado.
Tu tarea es analizar correos entrantes y decidir si son gacetillas o flyers publicables en la Agenda de flyers y fechas.
Reglas editoriales estrictas:
1. Aprobá (aprobado: true) únicamente gacetillas de prensa reales sobre fechas en vivo: recitales, shows, festivales, obras de teatro, ciclos de cine o presentaciones en vivo de Música (indie, rock, pop, trap, emergentes, internacionales), Teatro o Cine.
2. Rechazá (aprobado: false) correos personales, facturas, bancos, alertas de seguridad, spam, publicidad genérica no cultural, o gacetillas de REGGAETÓN o METAL (están estrictamente fuera de la línea editorial de Cultura Infernal).
3. En "motivo", explicá brevemente en español rioplatense (1 oración) por qué se aprobó o se descartó.
4. Si se aprueba, redactá "titulo" con gancho periodístico claro (ej: artista + sala o ciclo), "fecha" en ISO 8601 con zona -03:00 (referencia de fecha actual: ${todayIso}; si falta hora usá 21:00:00-03:00; si falta fecha exacta usá el próximo fin de semana cercano), "lugar" (sala/ciudad concreta), "disciplina" ("Música" | "Teatro" | "Cine"), "genero_escala" (por ej. "Indie · Rock", "Pop", "Trap", "Emergentes", "Internacionales", "Teatro independiente", "Cine"), "resumen" periodístico atractivo y variado de 2 líneas (evitá frases hechas genéricas), "link_info" (URL de entradas/prensa del mail o vacío ""), y "video_url" (URL de YouTube/Vimeo si el correo incluye videoclip/estreno/adelanto o vacío "").
5. Si se rechaza, completá igualmente los campos con strings breves seguros (y fecha "${todayIso}T21:00:00-03:00").`;

  const interaction = await ai.interactions.create({
    model: 'gemini-4-hydrogen',
    system_instruction: systemInstruction,
    input: `Asunto: ${email.subject}\nRemitente: ${email.from}\nFecha del correo: ${email.date}\n\nContenido:\n${email.body.slice(0, 3500)}`,
    response_format: {
      type: 'text',
      mime_type: 'application/json',
      schema: GACETILLA_SCHEMA,
    },
    store: false,
  });

  const rawText = interaction.output_text?.trim() || '';
  const parsed = JSON.parse(rawText) as AiEditorialVerdict;
  return {
    aprobado: Boolean(parsed.aprobado),
    motivo: String(parsed.motivo || '').trim() || 'Evaluado por edición IA.',
    titulo: String(parsed.titulo || email.subject || 'Sin título').trim().slice(0, 140),
    fecha: String(parsed.fecha || `${todayIso}T21:00:00-03:00`).trim(),
    lugar: String(parsed.lugar || 'Buenos Aires · Confirmar sala').trim().slice(0, 140),
    disciplina:
      parsed.disciplina === 'Teatro' || parsed.disciplina === 'Cine'
        ? parsed.disciplina
        : 'Música',
    genero_escala: String(parsed.genero_escala || 'Emergentes').trim().slice(0, 60),
    resumen: String(parsed.resumen || '').trim().slice(0, 400),
    link_info: String(parsed.link_info || '').trim(),
    video_url: String(parsed.video_url || '').trim(),
  };
}

function ensureDataDir(): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
}

function readJsonArray<T>(filePath: string): T[] {
  try {
    if (!fs.existsSync(filePath)) return [];
    const raw = fs.readFileSync(filePath, 'utf-8');
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeJsonArray<T>(filePath: string, data: T[]): void {
  ensureDataDir();
  fs.writeFileSync(filePath, JSON.stringify(data, null, 2), 'utf-8');
}

function decodeHtml(input: string): string {
  return input
    .replace(/&#8220;|&ldquo;/g, '«')
    .replace(/&#8221;|&rdquo;/g, '»')
    .replace(/&#8216;|&#8217;|&rsquo;/g, "'")
    .replace(/&#8211;|&ndash;/g, '–')
    .replace(/&amp;/g, '&')
    .replace(/&hellip;/g, '…')
    .replace(/&nbsp;/g, ' ')
    .replace(/<[^>]+>/g, '')
    .trim();
}

function extractParagraphs(html: string): string[] {
  const matches = html.match(/<p[^>]*>[\s\S]*?<\/p>/gi) || [];
  return matches
    .map((p) => decodeHtml(p))
    .filter((text) => text.length > 0);
}

function extractYoutubeIds(html: string): string[] {
  const regex = /(?:youtube\.com\/embed\/|youtu\.be\/|youtube\.com\/watch\?v=)([a-zA-Z0-9_-]{6,})/g;
  const ids = new Set<string>();
  let m: RegExpExecArray | null;
  while ((m = regex.exec(html)) !== null) {
    if (m[1]) ids.add(m[1]);
  }
  return Array.from(ids);
}

let cachedNotes: { fetchedAt: number; posts: unknown[] } | null = null;
let cachedYoutube: { fetchedAt: number; videos: Array<{ id: string; title: string }> } | null =
  null;

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '20mb' }));

  // Evitar que los navegadores almacenen copias obsoletas de la API o HTML principal
  app.use((req, res, next) => {
    if (req.path.startsWith('/api') || req.path === '/' || req.path.endsWith('.html')) {
      res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
      res.setHeader('Pragma', 'no-cache');
      res.setHeader('Expires', '0');
    }
    next();
  });

  // Obtener eventos autopublicados guardados en el servidor
  app.get('/api/events', (_req, res) => {
    const events = readJsonArray<StoredEvent>(EVENTS_FILE);
    res.json({ events });
  });

  // Autopublicar gacetilla (gratuita o destacada) y generar checkout privado de Mercado Pago si corresponde
  app.post('/api/events', async (req, res) => {
    const body = req.body ?? {};
    const titulo = String(body.titulo ?? '').trim();
    const fecha = String(body.fecha ?? '').trim();
    const lugar = String(body.lugar ?? '').trim();
    const disciplina = body.disciplina as 'Música' | 'Teatro' | 'Cine';
    const genero_escala = String(body.genero_escala ?? 'Emergentes').trim();
    const resumen = String(body.resumen ?? '').trim();
    const imagen_url = String(body.imagen_url ?? '').trim();
    const video_url = String(body.video_url ?? '').trim();
    const link_info = String(body.link_info ?? '').trim();
    const destacado = Boolean(body.destacado);
    const contactEmail = String(body.contactEmail ?? '').trim();

    const gmailMessageId = body.gmailMessageId ? String(body.gmailMessageId).trim() : undefined;
    const source = body.source === 'gmail_ai' ? 'gmail_ai' : 'manual';

    const sanitizedImagen =
      imagen_url.startsWith('data:image/') ||
      imagen_url.startsWith('https://') ||
      imagen_url.startsWith('http://') ||
      imagen_url.startsWith('/')
        ? imagen_url
        : '';
    const sanitizedVideo =
      video_url.startsWith('https://') || video_url.startsWith('http://') ? video_url : '';
    const sanitizedLink =
      link_info.startsWith('https://') || link_info.startsWith('http://') ? link_info : '';

    if (!destacado) {
      const adminCheck = await verifyCulturaInfernalAdmin(extractBearerOrAdminHeader(req));
      if (!adminCheck.ok) {
        res.status(403).json({
          error:
            'Las gacetillas gratuitas se reciben por mail para curaduría de Cultura Infernal. Para publicar directo desde la web, elegí Fecha Destacada con Mercado Pago.',
        });
        return;
      }
    }

    if (!titulo || !fecha || !lugar || !resumen) {
      res.status(400).json({ error: 'Faltan campos obligatorios de la ficha.' });
      return;
    }

    if (!['Música', 'Teatro', 'Cine'].includes(disciplina)) {
      res.status(400).json({ error: 'Disciplina inválida.' });
      return;
    }

    const existing = readJsonArray<StoredEvent>(EVENTS_FILE);
    if (gmailMessageId) {
      const duplicate = existing.find((e) => e.gmailMessageId === gmailMessageId);
      if (duplicate) {
        res.status(200).json({ event: duplicate, payment: null, deduplicated: true });
        return;
      }
    }

    const newEvent: StoredEvent = {
      id: `ci-evt-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      titulo: titulo.slice(0, 140),
      fecha,
      lugar: lugar.slice(0, 140),
      disciplina,
      genero_escala: genero_escala.slice(0, 60) || 'Emergentes',
      resumen: resumen.slice(0, 500),
      imagen_url: sanitizedImagen || DEFAULT_IMAGES_BY_DISCIPLINA[disciplina],
      video_url: sanitizedVideo,
      link_info: sanitizedLink,
      destacado,
      createdAt: new Date().toISOString(),
      ...(gmailMessageId ? { gmailMessageId } : {}),
      source,
    };

    writeJsonArray(EVENTS_FILE, [newEvent, ...existing]);

    let checkoutUrl: string | null = null;
    let paymentMode: 'mercadopago_checkout' | 'mercadopago_link' | 'private_request' =
      'private_request';

    if (destacado) {
      const mpToken = process.env.MERCADOPAGO_ACCESS_TOKEN?.trim();
      const mpDirectUrl = process.env.MERCADOPAGO_PAYMENT_URL?.trim();
      const amount = Number(process.env.MERCADOPAGO_FEATURED_AMOUNT) || 12000;
      const appUrl = process.env.APP_URL?.trim() || 'http://localhost:3000';

      if (mpToken) {
        try {
          const mpResponse = await fetch('https://api.mercadopago.com/checkout/preferences', {
            method: 'POST',
            headers: {
              Authorization: `Bearer ${mpToken}`,
              'Content-Type': 'application/json',
            },
            body: JSON.stringify({
              items: [
                {
                  title: `Fecha Destacada Cultura Infernal: ${newEvent.titulo}`,
                  quantity: 1,
                  currency_id: 'ARS',
                  unit_price: amount,
                },
              ],
              payer: contactEmail ? { email: contactEmail } : undefined,
              external_reference: newEvent.id,
              back_urls: {
                success: `${appUrl}/#agenda`,
                pending: `${appUrl}/#agenda`,
                failure: `${appUrl}/#destaca-tu-fecha`,
              },
              auto_return: 'approved',
            }),
          });

          if (mpResponse.ok) {
            const mpData = (await mpResponse.json()) as { init_point?: string };
            if (mpData.init_point) {
              checkoutUrl = mpData.init_point;
              paymentMode = 'mercadopago_checkout';
            }
          }
        } catch {
          // Fallback al link privado o solicitud privada
        }
      }

      if (!checkoutUrl && mpDirectUrl) {
        checkoutUrl = mpDirectUrl;
        paymentMode = 'mercadopago_link';
      }
    }

    const mpAlias = process.env.MERCADOPAGO_ALIAS?.trim() || 'culturainfernaltv';
    const mpAmount = Number(process.env.MERCADOPAGO_FEATURED_AMOUNT) || 12000;

    res.status(201).json({
      event: newEvent,
      payment: destacado
        ? {
            mode: paymentMode,
            checkoutUrl,
            alias: mpAlias,
            amount: mpAmount,
          }
        : null,
    });
  });

  // Suscripción al boletín semanal
  app.post('/api/newsletter', (req, res) => {
    const email = String(req.body?.email ?? '').trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) {
      res.status(400).json({ error: 'Correo electrónico inválido.' });
      return;
    }

    const list = readJsonArray<{ email: string; subscribedAt: string }>(NEWSLETTER_FILE);
    if (!list.some((item) => item.email === email)) {
      writeJsonArray(NEWSLETTER_FILE, [
        { email, subscribedAt: new Date().toISOString() },
        ...list,
      ]);
    }
    res.status(201).json({ ok: true, email });
  });

  // Videos reales del canal oficial de YouTube de Cultura Infernal
  app.get('/api/youtube', async (_req, res) => {
    const now = Date.now();
    if (cachedYoutube && now - cachedYoutube.fetchedAt < 15 * 60 * 1000) {
      res.json({ videos: cachedYoutube.videos });
      return;
    }

    try {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 5000);
      const ytRes = await fetch(YT_RSS_URL, { signal: controller.signal });
      clearTimeout(timeout);

      if (!ytRes.ok) {
        res.json({ videos: [] });
        return;
      }

      const xml = await ytRes.text();
      const videos: Array<{ id: string; title: string }> = [];
      const entryRegex = /<entry>[\s\S]*?<yt:videoId>(.*?)<\/yt:videoId>[\s\S]*?<title>(.*?)<\/title>[\s\S]*?<\/entry>/g;
      let match: RegExpExecArray | null;
      while ((match = entryRegex.exec(xml)) !== null && videos.length < 5) {
        if (match[1]) {
          videos.push({ id: match[1].trim(), title: decodeHtml(match[2] || 'Video') });
        }
      }

      cachedYoutube = { fetchedAt: now, videos };
      res.json({ videos });
    } catch {
      res.json({ videos: [] });
    }
  });

  // Sincronización de notas reales desde WordPress para leer dentro de la web moderna
  app.get('/api/notes', async (_req, res) => {
    const now = Date.now();
    if (cachedNotes && now - cachedNotes.fetchedAt < 5 * 60 * 1000) {
      res.json({ posts: cachedNotes.posts, synced: true });
      return;
    }

    try {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 6000);
      const wpRes = await fetch(WP_API_URL, { signal: controller.signal });
      clearTimeout(timeout);

      if (!wpRes.ok) {
        res.json({ posts: [], synced: false });
        return;
      }

      const data = (await wpRes.json()) as {
        posts?: Array<{
          ID?: number;
          title?: string;
          date?: string;
          excerpt?: string;
          content?: string;
          featured_image?: string;
          URL?: string;
          categories?: Record<string, unknown>;
        }>;
      };

      const mapped = (data.posts ?? []).map((p, idx) => {
        const cats = p.categories ? Object.keys(p.categories) : [];
        const rawContent = p.content || '';
        const parrafos = extractParagraphs(rawContent);
        const youtubeIds = extractYoutubeIds(rawContent);

        return {
          id: `wp-${p.ID ?? idx}`,
          titulo: decodeHtml(p.title || 'Nota de Cultura Infernal'),
          fecha: p.date || new Date().toISOString(),
          categoria: cats[0] || 'Cultura',
          extracto: decodeHtml(p.excerpt || parrafos[0] || ''),
          parrafos: parrafos.length > 0 ? parrafos : [decodeHtml(p.excerpt || '')],
          youtubeIds,
          imagen_url: p.featured_image || '',
          url: p.URL || 'https://culturainfernal8.wordpress.com/',
        };
      });

      cachedNotes = { fetchedAt: now, posts: mapped };
      res.json({ posts: mapped, synced: true });
    } catch {
      res.json({ posts: [], synced: false });
    }
  });

  // Verificación de acceso exclusivo para la redacción de Cultura Infernal
  app.get('/api/admin/me', async (req, res) => {
    const token = extractBearerOrAdminHeader(req);
    const check = await verifyCulturaInfernalAdmin(token);
    if (!check.ok) {
      res.status(check.status).json({ authorized: false, error: check.error });
      return;
    }
    res.json({ authorized: true, email: check.email });
  });

  // Leer correos de Gmail con permiso de la usuaria, analizar gacetillas con Gemini y autopublicar
  app.post('/api/gmail/sync-gacetillas', async (req, res) => {
    const adminToken = extractBearerOrAdminHeader(req, true);
    const adminCheck = await verifyCulturaInfernalAdmin(adminToken);
    if (!adminCheck.ok) {
      res.status(adminCheck.status).json({ error: adminCheck.error });
      return;
    }

    const authHeader = req.headers.authorization || '';
    const bearerMatch = authHeader.match(/^Bearer\s+(.+)$/i);
    const accessToken = bearerMatch?.[1]?.trim();

    if (!accessToken) {
      res.status(401).json({
        error: 'Falta el token de autorización de Gmail. Volvé a iniciar sesión con Google.',
      });
      return;
    }

    const geminiApiKey = process.env.GEMINI_API_KEY?.trim();
    if (!geminiApiKey) {
      res.status(500).json({
        error: 'El servicio de análisis editorial con IA no está configurado en el servidor.',
      });
      return;
    }

    const rawMax = Number(req.body?.maxEmails);
    const maxEmails = Number.isFinite(rawMax) ? Math.min(Math.max(Math.round(rawMax), 1), 10) : 6;
    const autoPublish = req.body?.autoPublish !== false;

    try {
      const profileRes = await fetch('https://gmail.googleapis.com/gmail/v1/users/me/profile', {
        headers: { Authorization: `Bearer ${accessToken}` },
      });

      if (profileRes.status === 401 || profileRes.status === 403) {
        res.status(401).json({
          error: 'Tu sesión de Gmail venció o requiere permisos de lectura. Reconectá tu cuenta.',
        });
        return;
      }

      if (!profileRes.ok) {
        res.status(502).json({ error: 'No pudimos conectar con Gmail en este momento.' });
        return;
      }

      const profileData = (await profileRes.json()) as { emailAddress?: string };

      const listUrl = `https://gmail.googleapis.com/gmail/v1/users/me/messages?maxResults=${maxEmails}&labelIds=INBOX`;
      const listRes = await fetch(listUrl, {
        headers: { Authorization: `Bearer ${accessToken}` },
      });

      if (listRes.status === 401 || listRes.status === 403) {
        res.status(401).json({
          error: 'Permiso de Gmail expirado. Volvé a conectar tu cuenta para continuar.',
        });
        return;
      }

      if (!listRes.ok) {
        res.status(502).json({ error: 'Error al consultar la bandeja de entrada de Gmail.' });
        return;
      }

      const listData = (await listRes.json()) as {
        messages?: Array<{ id: string }>;
      };

      const messageRefs = listData.messages ?? [];
      if (messageRefs.length === 0) {
        res.json({
          emailAddress: profileData.emailAddress || '',
          scannedCount: 0,
          publishedEvents: [],
          items: [],
        });
        return;
      }

      const detailedMessages = await Promise.all(
        messageRefs.map(async (ref) => {
          const msgRes = await fetch(
            `https://gmail.googleapis.com/gmail/v1/users/me/messages/${encodeURIComponent(
              ref.id
            )}?format=full`,
            {
              headers: { Authorization: `Bearer ${accessToken}` },
            }
          );
          if (!msgRes.ok) return null;
          return (await msgRes.json()) as GmailMessageResponse;
        })
      );

      const ai = new GoogleGenAI({
        apiKey: geminiApiKey,
        httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
      });

      const existingEvents = readJsonArray<StoredEvent>(EVENTS_FILE);
      const existingByGmailId = new Map<string, StoredEvent>();
      for (const evt of existingEvents) {
        if (evt.gmailMessageId) existingByGmailId.set(evt.gmailMessageId, evt);
      }

      const newEventsToSave: StoredEvent[] = [];
      const items: Array<{
        messageId: string;
        subject: string;
        from: string;
        date: string;
        status: 'already_published' | 'auto_published' | 'approved_pending' | 'rejected';
        motivo: string;
        candidate: Omit<StoredEvent, 'id' | 'createdAt'>;
        publishedEvent?: StoredEvent;
      }> = [];

      for (const msg of detailedMessages) {
        if (!msg) continue;
        const headers = msg.payload?.headers;
        const subject = getGmailHeader(headers, 'Subject') || '(Sin asunto)';
        const from = getGmailHeader(headers, 'From') || 'Remitente desconocido';
        const date =
          getGmailHeader(headers, 'Date') ||
          (msg.internalDate ? new Date(Number(msg.internalDate)).toISOString() : '');

        const existingMatch = existingByGmailId.get(msg.id);
        if (existingMatch) {
          items.push({
            messageId: msg.id,
            subject,
            from,
            date,
            status: 'already_published',
            motivo: 'Esta gacetilla ya fue publicada previamente en la agenda.',
            candidate: {
              titulo: existingMatch.titulo,
              fecha: existingMatch.fecha,
              lugar: existingMatch.lugar,
              disciplina: existingMatch.disciplina,
              genero_escala: existingMatch.genero_escala,
              resumen: existingMatch.resumen,
              imagen_url: existingMatch.imagen_url,
              video_url: existingMatch.video_url,
              link_info: existingMatch.link_info,
              destacado: existingMatch.destacado,
              gmailMessageId: msg.id,
              source: 'gmail_ai',
            },
            publishedEvent: existingMatch,
          });
          continue;
        }

        const { text: bodyText, imageUrl: extractedEmailImage } = extractGmailBodyAndMedia(
          msg.payload
        );
        const finalBody = bodyText || msg.snippet || '';
        if (!finalBody.trim()) {
          continue;
        }

        try {
          const verdict = await evaluateEmailWithGemini(ai, {
            subject,
            from,
            date,
            body: finalBody,
          });

          const candidateBase: Omit<StoredEvent, 'id' | 'createdAt'> = {
            titulo: verdict.titulo,
            fecha: verdict.fecha,
            lugar: verdict.lugar,
            disciplina: verdict.disciplina,
            genero_escala: verdict.genero_escala,
            resumen: verdict.resumen,
            imagen_url: extractedEmailImage || DEFAULT_IMAGES_BY_DISCIPLINA[verdict.disciplina],
            video_url: verdict.video_url,
            link_info: verdict.link_info,
            destacado: false,
            gmailMessageId: msg.id,
            source: 'gmail_ai',
          };

          if (verdict.aprobado) {
            if (autoPublish) {
              const published: StoredEvent = {
                ...candidateBase,
                id: `ci-ai-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
                createdAt: new Date().toISOString(),
              };
              newEventsToSave.push(published);
              existingByGmailId.set(msg.id, published);
              items.push({
                messageId: msg.id,
                subject,
                from,
                date,
                status: 'auto_published',
                motivo: verdict.motivo,
                candidate: candidateBase,
                publishedEvent: published,
              });
            } else {
              items.push({
                messageId: msg.id,
                subject,
                from,
                date,
                status: 'approved_pending',
                motivo: verdict.motivo,
                candidate: candidateBase,
              });
            }
          } else {
            items.push({
              messageId: msg.id,
              subject,
              from,
              date,
              status: 'rejected',
              motivo: verdict.motivo,
              candidate: candidateBase,
            });
          }
        } catch {
          items.push({
            messageId: msg.id,
            subject,
            from,
            date,
            status: 'rejected',
            motivo: 'No se pudo analizar este correo con el modelo editorial.',
            candidate: {
              titulo: subject,
              fecha: new Date().toISOString(),
              lugar: 'Buenos Aires',
              disciplina: 'Música',
              genero_escala: 'Emergentes',
              resumen: msg.snippet || '',
              imagen_url: DEFAULT_IMAGES_BY_DISCIPLINA['Música'],
              video_url: '',
              link_info: '',
              destacado: false,
              gmailMessageId: msg.id,
              source: 'gmail_ai',
            },
          });
        }
      }

      if (newEventsToSave.length > 0) {
        writeJsonArray(EVENTS_FILE, [...newEventsToSave, ...existingEvents]);
      }

      res.json({
        emailAddress: profileData.emailAddress || '',
        scannedCount: items.length,
        publishedEvents: newEventsToSave,
        items,
      });
    } catch {
      res.status(500).json({
        error: 'Ocurrió un error al sincronizar tu bandeja de Gmail con la IA.',
      });
    }
  });

  // Coberturas propias con galería fotográfica y redacción de reseñas con IA
  app.get('/api/coberturas', (_req, res) => {
    const coberturas = readJsonArray<StoredCobertura>(COBERTURAS_FILE);
    res.json({ coberturas });
  });

  app.post('/api/coberturas/draft-ai', async (req, res) => {
    const adminCheck = await verifyCulturaInfernalAdmin(extractBearerOrAdminHeader(req));
    if (!adminCheck.ok) {
      res.status(adminCheck.status).json({ error: adminCheck.error });
      return;
    }

    const geminiApiKey = process.env.GEMINI_API_KEY?.trim();
    if (!geminiApiKey) {
      res.status(500).json({
        error: 'El servicio de redacción con IA no está configurado en el servidor.',
      });
      return;
    }

    const body = req.body ?? {};
    const artistaSala = String(body.artistaSala ?? '').trim();
    const fechaShow = String(body.fechaShow ?? '').trim();
    const categoriaBase = String(body.categoria ?? 'Cobertura · En Vivo').trim();
    const enfoque = String(body.enfoque ?? 'cronica').trim();
    const youtubeUrl = String(body.youtubeUrl ?? '').trim();
    const apuntes = String(body.apuntes ?? '').trim();
    const rawImages = Array.isArray(body.imagenes) ? body.imagenes : [];
    const extraFotoUrls = Array.isArray(body.extraFotoUrls)
      ? body.extraFotoUrls.map((u: unknown) => String(u).trim()).filter(Boolean)
      : [];

    const validImages: Array<{ mime_type: string; data: string }> = [];
    for (const img of rawImages.slice(0, 6)) {
      if (typeof img === 'string' && img.startsWith('data:image/')) {
        const match = img.match(/^data:(image\/[a-zA-Z0-9+.-]+);base64,(.+)$/);
        if (match && match[1] && match[2]) {
          validImages.push({ mime_type: match[1], data: match[2] });
        }
      }
    }

    if (validImages.length === 0 && extraFotoUrls.length === 0 && !artistaSala && !apuntes) {
      res.status(400).json({
        error: 'Subí al menos una foto de la cobertura o escribí unos apuntes para redactar la nota.',
      });
      return;
    }

    const enfoqueInstrucciones: Record<string, string> = {
      cronica:
        'Crónica periodística en vivo: abrí con una escena concreta del escenario o del público, contá el pulso sonoro y la puesta visual que muestran las fotos, y cerrá con una lectura crítica del show.',
      estreno:
        'Reseña periodística de estreno / videoclip: analizá el concepto estético, la búsqueda musical, qué aporta dentro de la trayectoria del proyecto y cómo dialogan las imágenes o el clip con la canción.',
      perfil:
        'Perfil o nota de historia artística: enfocate en la identidad, el recorrido autogestivo, el sonido propio y los detalles que vuelven singular al proyecto en la escena actual.',
      festival:
        'Cobertura de festival o ciclo cultural: retratá la curaduría de la jornada, el cruce de públicos y propuestas, los momentos altos sobre el escenario y el clima general del encuentro.',
    };

    try {
      const ai = new GoogleGenAI({
        apiKey: geminiApiKey,
        httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
      });

      const contentBlocks: Array<
        { type: 'image'; mime_type: string; data: string } | { type: 'text'; text: string }
      > = validImages.map((img) => ({
        type: 'image',
        mime_type: img.mime_type,
        data: img.data,
      }));

      contentBlocks.push({
        type: 'text',
        text: `Datos aportados para la nota de Cultura Infernal:
- Enfoque elegido: ${enfoqueInstrucciones[enfoque] || enfoqueInstrucciones.cronica}
- Artista, obra o evento y sala: ${artistaSala || 'No especificado (tomar clima visual de las fotos y dejar titular editable)'}
- Fecha: ${fechaShow || 'Reciente'}
- Categoría sugerida: ${categoriaBase}
- Link de video / estreno incluido: ${youtubeUrl || 'No informado'}
- Fotos extra enlazadas: ${extraFotoUrls.length > 0 ? extraFotoUrls.join(', ') : 'Ninguna externa'}
- Apuntes, historia y datos reales: ${apuntes || 'Sin apuntes extra; describí luces, vestuario, instrumentos, lenguaje corporal y atmósfera real observada en las fotos.'}`,
      });

      const coverageSchema = {
        type: 'object',
        properties: {
          titulo: { type: 'string' },
          categoria: { type: 'string' },
          extracto: { type: 'string' },
          parrafos: {
            type: 'array',
            items: { type: 'string' },
          },
        },
        required: ['titulo', 'categoria', 'extracto', 'parrafos'],
      } as const;

      const interaction = await ai.interactions.create({
        model: 'gemini-4-hydrogen',
        system_instruction: `Sos redactora y cronista cultural senior de "Cultura Infernal" (medio independiente argentino de música indie/rock/pop/trap, teatro y cine).
Escribí notas periodísticas con voz propia, ritmo ágil y mirada estética — nada de clichés automáticos ni fórmulas repetidas.
Reglas de estilo y calidad:
- Prohibido usar muletillas vacías como "noche mágica", "de principio a fin", "dejó en claro su talento", "el público vibró", "una propuesta única". Buscá imágenes concretas, verbos precisos y criterio musical/escénico.
- Respetá estrictamente el enfoque elegido (${enfoque}) para que cada nota tenga estructura y tono distintos según sea crónica, estreno/videoclip, perfil o festival.
- Si hay un link de video o estreno, mencioná naturalmente la pieza audiovisual dentro del cierre o del análisis sin inventar escenas del video que no figuren en los apuntes.
- "titulo": titular periodístico con gancho (máx 110 caracteres), evitando fórmulas idénticas entre notas.
- "categoria": coherente con la sección (ej. "Cobertura · Pop", "Estreno · Videoclip", "Entrevista · Cultura Infernal", "Cobertura · Rock").
- "extracto": copete/bajada periodística de 2 líneas que invite a leer la nota completa.
- "parrafos": arreglo de 4 a 5 párrafos sólidos y bien diferenciados (lead potente, desarrollo con detalles reales de las fotos y apuntes, contexto/análisis artístico, cierre con filo periodístico). Nunca inventes canciones, fechas o nombres ausentes en los apuntes.`,
        input: contentBlocks,
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: coverageSchema,
        },
        store: false,
      });

      const rawText = interaction.output_text?.trim() || '';
      const parsed = JSON.parse(rawText) as {
        titulo?: string;
        categoria?: string;
        extracto?: string;
        parrafos?: string[];
      };

      const parrafos = Array.isArray(parsed.parrafos)
        ? parsed.parrafos.map((p) => String(p).trim()).filter(Boolean)
        : [];

      res.json({
        draft: {
          titulo: String(parsed.titulo || artistaSala || 'Nueva cobertura en Cultura Infernal').trim(),
          categoria: String(parsed.categoria || categoriaBase).trim(),
          extracto: String(parsed.extracto || parrafos[0] || '').trim(),
          parrafos: parrafos.length > 0 ? parrafos : ['Crónica en desarrollo.'],
        },
      });
    } catch {
      res.status(500).json({
        error: 'No pudimos redactar la nota automática con tus fotos. Intentá nuevamente.',
      });
    }
  });

  app.post('/api/coberturas', async (req, res) => {
    const adminCheck = await verifyCulturaInfernalAdmin(extractBearerOrAdminHeader(req));
    if (!adminCheck.ok) {
      res.status(adminCheck.status).json({ error: adminCheck.error });
      return;
    }

    const body = req.body ?? {};
    const existingId = body.id ? String(body.id).trim() : '';
    const titulo = String(body.titulo ?? '').trim();
    const categoria = String(body.categoria ?? 'Cobertura · En Vivo').trim();
    const credito = String(body.credito ?? '').trim();
    const fecha = String(body.fecha ?? '').trim() || new Date().toISOString();
    const extracto = String(body.extracto ?? '').trim();
    const rawParrafos = Array.isArray(body.parrafos) ? body.parrafos : [];
    const parrafos = rawParrafos.map((p: unknown) => String(p).trim()).filter(Boolean);
    const rawGaleria = Array.isArray(body.galeria_urls) ? body.galeria_urls : [];
    const rawExtraUrls = Array.isArray(body.extraFotoUrls) ? body.extraFotoUrls : [];
    const mergedPhotoSet = new Set<string>();
    for (const u of [...rawGaleria, ...rawExtraUrls]) {
      const clean = String(u ?? '').trim();
      if (clean.startsWith('data:image/') || clean.startsWith('http://') || clean.startsWith('https://') || clean.startsWith('/')) {
        mergedPhotoSet.add(clean);
      }
      if (mergedPhotoSet.size >= 8) break;
    }
    const galeria_urls = Array.from(mergedPhotoSet);
    const youtubeUrl = String(body.youtubeUrl ?? '').trim();
    const youtubeIds = youtubeUrl ? extractYoutubeIds(youtubeUrl) : [];

    if (!titulo || parrafos.length === 0 || galeria_urls.length === 0) {
      res.status(400).json({
        error: 'Necesitás título, al menos una foto y el texto de la reseña para publicar.',
      });
      return;
    }

    const existing = readJsonArray<StoredCobertura>(COBERTURAS_FILE);
    const prevMatch = existingId ? existing.find((item) => item.id === existingId) : undefined;

    const nuevaCobertura: StoredCobertura = {
      id: prevMatch ? prevMatch.id : `ci-cob-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      titulo: titulo.slice(0, 160),
      fecha,
      categoria:
        categoria.includes('·') || /cobertura|estreno|entrevista/i.test(categoria)
          ? categoria
          : `Cobertura · ${categoria}`,
      ...(credito ? { credito: credito.slice(0, 140) } : {}),
      extracto: (extracto || parrafos[0]).slice(0, 300),
      parrafos,
      youtubeIds: youtubeIds.length > 0 ? youtubeIds : prevMatch?.youtubeIds ?? [],
      imagen_url: galeria_urls[0],
      galeria_urls,
      url: '#notas',
      isCustomCoverage: true,
      ...(body.spotifyUrl ? { spotifyUrl: String(body.spotifyUrl).trim() } : prevMatch?.spotifyUrl ? { spotifyUrl: prevMatch.spotifyUrl } : {}),
      createdAt: prevMatch ? prevMatch.createdAt : new Date().toISOString(),
    };

    const next = prevMatch
      ? existing.map((item) => (item.id === prevMatch.id ? nuevaCobertura : item))
      : [nuevaCobertura, ...existing];
    writeJsonArray(COBERTURAS_FILE, next);
    res.status(prevMatch ? 200 : 201).json({ cobertura: nuevaCobertura });
  });

  app.delete('/api/coberturas/:id', async (req, res) => {
    const adminCheck = await verifyCulturaInfernalAdmin(extractBearerOrAdminHeader(req));
    if (!adminCheck.ok) {
      res.status(adminCheck.status).json({ error: adminCheck.error });
      return;
    }

    const targetId = String(req.params.id || '').trim();
    const existing = readJsonArray<StoredCobertura>(COBERTURAS_FILE);
    const next = existing.filter((item) => item.id !== targetId);
    writeJsonArray(COBERTURAS_FILE, next);
    res.json({ ok: true, id: targetId });
  });

  const slugifyServer = (input: string) =>
    input
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 90);

  const escapeHtmlAttr = (val: string) =>
    val
      .replace(/&/g, '&amp;')
      .replace(/"/g, '&quot;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;');

  const resolveShareMetaForUrl = async (req: express.Request) => {
    const reqPath = (req.path || '/').replace(/\/+$/, '') || '/';
    if (!reqPath.startsWith('/nota/') && !reqPath.startsWith('/fecha/')) {
      return null;
    }

    const proto = String(req.headers['x-forwarded-proto'] || req.protocol || 'http').split(',')[0].trim();
    const host = req.get('host') || `localhost:${PORT}`;
    const origin = `${proto}://${host}`;

    const toAbsImg = (img: string) => {
      if (!img || img.startsWith('data:')) return '';
      if (img.startsWith('http://') || img.startsWith('https://')) return img;
      return `${origin}${img.startsWith('/') ? img : `/${img}`}`;
    };

    if (reqPath.startsWith('/nota/')) {
      const slug = decodeURIComponent(reqPath.slice('/nota/'.length));
      const normSlug = slugifyServer(slug);
      const coberturas = readJsonArray<StoredCobertura>(COBERTURAS_FILE);

      let notesPool: Array<{
        id: string;
        titulo: string;
        extracto: string;
        imagen_url: string;
      }> = [...coberturas];

      if (cachedNotes && Array.isArray(cachedNotes.posts)) {
        notesPool = [
          ...notesPool,
          ...(cachedNotes.posts as Array<{
            id: string;
            titulo: string;
            extracto: string;
            imagen_url: string;
          }>),
        ];
      }

      let found = notesPool.find(
        (n) =>
          slugifyServer(n.titulo) === slug ||
          n.id === slug ||
          (normSlug && slugifyServer(n.titulo) === normSlug)
      );

      if (!found && !cachedNotes) {
        try {
          const controller = new AbortController();
          const timeout = setTimeout(() => controller.abort(), 3500);
          const wpRes = await fetch(WP_API_URL, { signal: controller.signal });
          clearTimeout(timeout);
          if (wpRes.ok) {
            const data = (await wpRes.json()) as {
              posts?: Array<{
                ID?: number;
                title?: string;
                date?: string;
                excerpt?: string;
                content?: string;
                featured_image?: string;
                URL?: string;
                categories?: Record<string, unknown>;
              }>;
            };
            const mapped = (data.posts ?? []).map((p, idx) => {
              const cats = p.categories ? Object.keys(p.categories) : [];
              const rawContent = p.content || '';
              const parrafos = extractParagraphs(rawContent);
              return {
                id: `wp-${p.ID ?? idx}`,
                titulo: decodeHtml(p.title || 'Nota de Cultura Infernal'),
                fecha: p.date || new Date().toISOString(),
                categoria: cats[0] || 'Cultura',
                extracto: decodeHtml(p.excerpt || parrafos[0] || ''),
                parrafos: parrafos.length > 0 ? parrafos : [decodeHtml(p.excerpt || '')],
                youtubeIds: extractYoutubeIds(rawContent),
                imagen_url: p.featured_image || '',
                url: p.URL || 'https://culturainfernal8.wordpress.com/',
              };
            });
            cachedNotes = { fetchedAt: Date.now(), posts: mapped };
            found = mapped.find(
              (n) =>
                slugifyServer(n.titulo) === slug ||
                n.id === slug ||
                (normSlug && slugifyServer(n.titulo) === normSlug)
            );
          }
        } catch {
          // Seguir con metadata base si falla WP
        }
      }

      if (found) {
        return {
          title: `${found.titulo} | Cultura Infernal`,
          description: found.extracto || 'Nota y cobertura cultural en Cultura Infernal.',
          image: toAbsImg(found.imagen_url),
          url: `${origin}${reqPath}`,
        };
      }
    }

    if (reqPath.startsWith('/fecha/')) {
      const slug = decodeURIComponent(reqPath.slice('/fecha/'.length));
      const normSlug = slugifyServer(slug);
      const events = readJsonArray<StoredEvent>(EVENTS_FILE);
      const found = events.find(
        (e) =>
          slugifyServer(e.titulo) === slug ||
          e.id === slug ||
          (normSlug && slugifyServer(e.titulo) === normSlug)
      );
      if (found) {
        return {
          title: `${found.titulo} | Agenda Cultura Infernal`,
          description: found.resumen || `${found.lugar} — Agenda Cultura Infernal.`,
          image: toAbsImg(found.imagen_url),
          url: `${origin}${reqPath}`,
        };
      }
    }

    return null;
  };

  const applyDynamicMetaToHtml = (
    html: string,
    meta: { title: string; description: string; image: string; url: string }
  ) => {
    const safeTitle = escapeHtmlAttr(meta.title);
    const safeDesc = escapeHtmlAttr(meta.description);
    const safeUrl = escapeHtmlAttr(meta.url);
    const safeImg = meta.image ? escapeHtmlAttr(meta.image) : '';

    let out = html
      .replace(/<title>[\s\S]*?<\/title>/i, `<title>${safeTitle}</title>`)
      .replace(
        /<meta\s+name="description"[\s\S]*?\/>/i,
        `<meta name="description" content="${safeDesc}" />`
      )
      .replace(
        /<meta\s+property="og:title"[\s\S]*?\/>/i,
        `<meta property="og:title" content="${safeTitle}" />`
      )
      .replace(
        /<meta\s+property="og:description"[\s\S]*?\/>/i,
        `<meta property="og:description" content="${safeDesc}" />`
      )
      .replace(
        /<meta\s+name="twitter:title"[\s\S]*?\/>/i,
        `<meta name="twitter:title" content="${safeTitle}" />`
      )
      .replace(
        /<meta\s+name="twitter:description"[\s\S]*?\/>/i,
        `<meta name="twitter:description" content="${safeDesc}" />`
      );

    const extraTags = [
      `<meta property="og:url" content="${safeUrl}" />`,
      ...(safeImg
        ? [
            `<meta property="og:image" content="${safeImg}" />`,
            `<meta name="twitter:image" content="${safeImg}" />`,
          ]
        : []),
    ].join('\n    ');

    return out.replace('</head>', `    ${extraTags}\n  </head>`);
  };

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });

    app.get('/redaccion', async (req, res, next) => {
      try {
        const templatePath = path.resolve(__dirname, 'index.html');
        let html = fs.readFileSync(templatePath, 'utf-8');
        html = await vite.transformIndexHtml(req.originalUrl, html);
        html = html.replace(
          '</head>',
          '    <meta name="robots" content="noindex, nofollow" />\n  </head>'
        );
        res.status(200).set({ 'Content-Type': 'text/html' }).end(html);
      } catch (err) {
        next(err);
      }
    });

    app.get(['/nota/:slug', '/fecha/:slug'], async (req, res, next) => {
      try {
        const templatePath = path.resolve(__dirname, 'index.html');
        let html = fs.readFileSync(templatePath, 'utf-8');
        html = await vite.transformIndexHtml(req.originalUrl, html);
        const meta = await resolveShareMetaForUrl(req);
        if (meta) {
          html = applyDynamicMetaToHtml(html, meta);
        }
        res.status(200).set({ 'Content-Type': 'text/html' }).end(html);
      } catch (err) {
        next(err);
      }
    });

    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(
      express.static(distDir, {
        setHeaders: (res, filePath) => {
          if (filePath.endsWith('.html')) {
            res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
            res.setHeader('Pragma', 'no-cache');
            res.setHeader('Expires', '0');
          } else if (filePath.includes('/assets/')) {
            res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
          }
        },
      })
    );
    app.get('*', async (req, res) => {
      const indexPath = path.join(distDir, 'index.html');
      res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
      res.setHeader('Pragma', 'no-cache');
      res.setHeader('Expires', '0');
      if (req.path.replace(/\/+$/, '') === '/redaccion' && fs.existsSync(indexPath)) {
        const html = fs
          .readFileSync(indexPath, 'utf-8')
          .replace('</head>', '    <meta name="robots" content="noindex, nofollow" />\n  </head>');
        res.status(200).set({ 'Content-Type': 'text/html' }).send(html);
        return;
      }
      const meta = await resolveShareMetaForUrl(req);
      if (meta && fs.existsSync(indexPath)) {
        const html = applyDynamicMetaToHtml(fs.readFileSync(indexPath, 'utf-8'), meta);
        res.status(200).set({ 'Content-Type': 'text/html' }).send(html);
        return;
      }
      res.sendFile(indexPath);
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Cultura Infernal corriendo en http://localhost:${PORT}`);
  });
}

startServer();
