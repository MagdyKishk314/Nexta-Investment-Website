import express from 'express';
import helmet from 'helmet';
import nodemailer from 'nodemailer';
import { appendFile, mkdir, readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { header, footer } from './lib/layout.js';
import { servicesBySlug } from './lib/services.js';
import { servicePage } from './lib/service-page.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.env.PORT) || 3000;
const IS_PROD = process.env.NODE_ENV === 'production';
const DATA_DIR = path.join(__dirname, 'data');
const VIEWS_DIR = path.join(__dirname, 'views');
const SUBMISSIONS_FILE = path.join(DATA_DIR, 'contact-submissions.jsonl');
const INDUSTRIES = new Set(['', 'Real estate', 'Contractors', 'B2B', 'B2C', 'Surveys', 'Other']);
// Changes on every restart, so browsers fetch fresh CSS/JS after a deploy.
const ASSET_VERSION = Date.now().toString(36);
const PRICING = new Set(['', 'Pay per lead', 'Pay per hour']);
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const app = express();
app.disable('x-powered-by');
if (process.env.TRUST_PROXY) app.set('trust proxy', process.env.TRUST_PROXY);

app.use(
  helmet({
    contentSecurityPolicy: {
      directives: {
        'default-src': ["'self'"],
        'style-src': ["'self'", 'https://fonts.googleapis.com'],
        'font-src': ["'self'", 'https://fonts.gstatic.com'],
        'img-src': ["'self'", 'data:'],
        'media-src': ["'self'"],
        'form-action': ["'self'"],
        'upgrade-insecure-requests': process.env.NODE_ENV === 'production' ? [] : null,
      },
    },
  })
);

// ---- Email (optional) -------------------------------------------------------
// Set SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS, CONTACT_TO (and optionally
// CONTACT_FROM) to have form submissions emailed. Otherwise they are only saved
// to data/contact-submissions.jsonl.
const mailer = process.env.SMTP_HOST
  ? nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port: Number(process.env.SMTP_PORT) || 587,
      secure: Number(process.env.SMTP_PORT) === 465,
      auth: process.env.SMTP_USER
        ? { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS }
        : undefined,
    })
  : null;

// ---- Simple in-memory rate limit for the contact endpoint --------------------
const WINDOW_MS = 15 * 60 * 1000;
const MAX_PER_WINDOW = 5;
const hits = new Map();
function rateLimited(ip) {
  const now = Date.now();
  const recent = (hits.get(ip) || []).filter((t) => now - t < WINDOW_MS);
  recent.push(now);
  hits.set(ip, recent);
  return recent.length > MAX_PER_WINDOW;
}
setInterval(() => {
  const now = Date.now();
  for (const [ip, times] of hits) {
    if (times.every((t) => now - t >= WINDOW_MS)) hits.delete(ip);
  }
}, WINDOW_MS).unref();

const clean = (v, max) => (typeof v === 'string' ? v.trim().slice(0, max) : '');

// ---- Routes -----------------------------------------------------------------
app.get('/healthz', (_req, res) => res.json({ ok: true }));

app.post(
  '/api/contact',
  express.urlencoded({ extended: false, limit: '20kb' }),
  express.json({ limit: '20kb' }),
  async (req, res) => {
    const body = req.body || {};

    // Honeypot: pretend success so bots don't retry.
    if (clean(body._gotcha, 200)) return res.json({ ok: true });

    if (rateLimited(req.ip)) {
      return res.status(429).json({ ok: false, error: 'Too many messages. Please try again later.' });
    }

    const entry = {
      name: clean(body.name, 200),
      company: clean(body.company, 200),
      email: clean(body.email, 254),
      industry: clean(body.industry, 50),
      pricing: clean(body.pricing, 50),
      message: clean(body.message, 5000),
    };

    const errors = {};
    if (!entry.name) errors.name = 'Please enter your name.';
    if (!EMAIL_RE.test(entry.email)) errors.email = 'Please enter a valid email address.';
    if (!entry.message) errors.message = 'Please tell us what you need.';
    if (!INDUSTRIES.has(entry.industry)) errors.industry = 'Please choose an industry from the list.';
    if (!PRICING.has(entry.pricing)) errors.pricing = 'Please choose a pricing option from the list.';
    if (Object.keys(errors).length) return res.status(400).json({ ok: false, errors });

    const record = { ...entry, receivedAt: new Date().toISOString(), ip: req.ip };

    try {
      await mkdir(DATA_DIR, { recursive: true });
      await appendFile(SUBMISSIONS_FILE, JSON.stringify(record) + '\n', 'utf8');
    } catch (err) {
      console.error('Failed to save contact submission:', err);
      return res.status(500).json({ ok: false, error: 'Could not save your message.' });
    }

    if (mailer && process.env.CONTACT_TO) {
      mailer
        .sendMail({
          from: process.env.CONTACT_FROM || process.env.SMTP_USER,
          to: process.env.CONTACT_TO,
          replyTo: entry.email,
          subject: `New campaign enquiry from ${entry.name}${entry.company ? ` (${entry.company})` : ''}`,
          text: [
            `Name: ${entry.name}`,
            `Company: ${entry.company || '-'}`,
            `Email: ${entry.email}`,
            `Industry: ${entry.industry || '-'}`,
            `Preferred pricing: ${entry.pricing || 'Not sure yet'}`,
            '',
            entry.message,
          ].join('\n'),
        })
        .catch((err) => console.error('Failed to email contact submission:', err));
    }

    res.json({ ok: true });
  }
);

// ---- Pages -----------------------------------------------------------------
// views/*.html hold each page's own content; <!-- @header --> and <!-- @footer -->
// are filled from lib/layout.js, and {{v}} with the asset version.
const pageCache = new Map();
async function renderView(file, currentPath) {
  const key = `${file}|${currentPath}`;
  if (IS_PROD && pageCache.has(key)) return pageCache.get(key);
  const src = await readFile(path.join(VIEWS_DIR, file), 'utf8');
  const html = src
    .replace('<!-- @header -->', () => header(currentPath))
    .replace('<!-- @footer -->', () => footer())
    .replaceAll('{{v}}', ASSET_VERSION);
  if (IS_PROD) pageCache.set(key, html);
  return html;
}
const sendHtml = (res, html, status = 200) =>
  res.status(status).set('Cache-Control', 'no-cache').type('html').send(html);

app.get('/', async (_req, res, next) => {
  try { sendHtml(res, await renderView('index.html', '/')); } catch (err) { next(err); }
});
app.get('/team', async (_req, res, next) => {
  try { sendHtml(res, await renderView('team.html', '/team')); } catch (err) { next(err); }
});
app.get('/services/:slug', (req, res, next) => {
  const service = servicesBySlug.get(req.params.slug);
  if (!service) return next();
  const key = `service|${service.slug}`;
  let html = IS_PROD && pageCache.get(key);
  if (!html) {
    html = servicePage(service, { assetVersion: ASSET_VERSION });
    if (IS_PROD) pageCache.set(key, html);
  }
  sendHtml(res, html);
});

app.use(
  express.static(path.join(__dirname, 'public'), {
    index: false,
    maxAge: IS_PROD ? '7d' : 0,
    setHeaders(res, filePath) {
      // Pages, styles and scripts change often and aren't fingerprinted: always revalidate (cheap 304 via ETag).
      if (/\.(html|css|js)$/.test(filePath)) res.setHeader('Cache-Control', 'no-cache');
    },
  })
);

app.use(async (req, res, next) => {
  try { sendHtml(res, await renderView('404.html', req.path), 404); } catch (err) { next(err); }
});

app.use((err, _req, res, _next) => {
  console.error(err);
  res.status(err.status || 500).json({ ok: false, error: 'Something went wrong.' });
});

app.listen(PORT, () => {
  console.log(`Nexta Investment site running at http://localhost:${PORT}`);
  if (!mailer) console.log('SMTP not configured: contact submissions are saved to data/contact-submissions.jsonl only.');
});
