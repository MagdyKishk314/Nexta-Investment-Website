import express from 'express';
import helmet from 'helmet';
import nodemailer from 'nodemailer';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import compression from 'compression';
import { header, footer } from './lib/layout.js';
import { servicesBySlug } from './lib/services.js';
import { servicePage } from './lib/service-page.js';
import { ASSET_VERSION, SITE, ORG, WEBSITE, seoTags, jsonLdTags } from './lib/page.js';
import { hubForPath, hubPaths } from './lib/hub-page.js';
import { handleLlms, handleLlmsFull, handleRobots } from './lib/llms.js';
import { handleBlog, handlePosts, handleImage, handleSitemap, handleFeed } from './lib/blog.js';
import { adminHandler } from './lib/admin.js';
import { handleCollect, CLARITY_ID, META_PIXEL_ID } from './lib/analytics.js';
import { leadStore, cleanSid } from './lib/leads.js';
import { credentialsAreSet } from './lib/auth.js';
import { db, safeDbError } from './lib/db.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.env.PORT) || 3000;
const IS_PROD = process.env.NODE_ENV === 'production';
const DATA_DIR = path.join(__dirname, 'data');
const VIEWS_DIR = path.join(__dirname, 'views');
const SUBMISSIONS_FILE = path.join(DATA_DIR, 'contact-submissions.jsonl');
const INDUSTRIES = new Set(['', 'Real estate', 'Contractors', 'B2B', 'B2C', 'Surveys', 'Other']);
const PRICING = new Set(['', 'Pay per lead', 'Pay per hour']);
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const leads = leadStore(SUBMISSIONS_FILE);

// Third-party analytics hosts, allowed only when their ids are set (see .env.example).
const CLARITY_HOSTS = CLARITY_ID ? ['https://www.clarity.ms', 'https://*.clarity.ms', 'https://c.bing.com'] : [];
const PIXEL_HOSTS = META_PIXEL_ID ? ['https://connect.facebook.net', 'https://www.facebook.com'] : [];

const app = express();
app.disable('x-powered-by');
if (process.env.TRUST_PROXY) app.set('trust proxy', process.env.TRUST_PROXY);

// One address per page: www and any extra domains (e.g. a misspelled nextainvestments.com, listed in
// REDIRECT_HOSTS) send visitors and search engines to the canonical site with a permanent redirect.
const CANONICAL_HOST = new URL(SITE).host;
const REDIRECT_HOSTS = new Set(
  [`www.${CANONICAL_HOST}`, ...(process.env.REDIRECT_HOSTS || '').split(',')].map((h) => h.trim().toLowerCase()).filter(Boolean)
);
REDIRECT_HOSTS.delete(CANONICAL_HOST);
app.use((req, res, next) => {
  if (REDIRECT_HOSTS.has((req.hostname || '').toLowerCase())) return res.redirect(301, SITE + req.originalUrl);
  next();
});
app.use(compression());

app.use(
  helmet({
    contentSecurityPolicy: {
      directives: {
        'default-src': ["'self'"],
        'style-src': ["'self'", 'https://fonts.googleapis.com'],
        'font-src': ["'self'", 'https://fonts.gstatic.com'],
        'script-src': ["'self'", 'https://va.vercel-scripts.com', ...CLARITY_HOSTS.slice(0, 2), ...PIXEL_HOSTS.slice(0, 1)],
        'connect-src': ["'self'", 'https://va.vercel-scripts.com', ...CLARITY_HOSTS, ...PIXEL_HOSTS],
        'img-src': ["'self'", 'data:', 'blob:', ...CLARITY_HOSTS, ...PIXEL_HOSTS],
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
      page: clean(body._page, 200), // the page the form was sent from
    };

    const errors = {};
    if (!entry.name) errors.name = 'Please enter your name.';
    if (!EMAIL_RE.test(entry.email)) errors.email = 'Please enter a valid email address.';
    if (!entry.message) errors.message = 'Please tell us what you need.';
    if (!INDUSTRIES.has(entry.industry)) errors.industry = 'Please choose an industry from the list.';
    if (!PRICING.has(entry.pricing)) errors.pricing = 'Please choose a pricing option from the list.';
    if (Object.keys(errors).length) return res.status(400).json({ ok: false, errors });

    // sid: the analytics visit id, so the admin can show where this lead came from.
    const record = { ...entry, sid: cleanSid(body._sid), receivedAt: new Date().toISOString(), ip: req.ip };

    try {
      await leads.save(record);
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

// ---- Analytics, blog and admin ----------------------------------------------
// The tracker posts text/plain JSON (sendBeacon can't send application/json without a preflight).
app.post('/api/collect', express.text({ type: () => true, limit: '32kb' }), handleCollect);
app.get('/api/posts', handlePosts);
app.all('/api/admin', express.json({ limit: '5mb' }), adminHandler({ leads }));
app.get('/blog', handleBlog);
app.get('/blog/feed.xml', handleFeed);
app.get('/blog/:slug', handleBlog);
app.get('/img/:id', handleImage);
app.get('/sitemap.xml', handleSitemap);
app.get('/robots.txt', handleRobots);
app.get('/llms.txt', handleLlms);
app.get('/llms-full.txt', handleLlmsFull);
app.get('/admin', async (_req, res, next) => {
  try {
    res.set({ 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex, nofollow' }).type('html').send(await renderView('admin.html', '/admin'));
  } catch (err) { next(err); }
});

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
    .replace('<!-- @seo -->', () => seoTags(currentPath))
    .replace('<!-- @org-ld -->', () => jsonLdTags([{ '@context': 'https://schema.org', ...ORG }, { '@context': 'https://schema.org', ...WEBSITE }]))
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
app.get('/privacy', async (_req, res, next) => {
  try { sendHtml(res, await renderView('privacy.html', '/privacy')); } catch (err) { next(err); }
});
app.get(hubPaths, (req, res) => {
  const key = `hub|${req.path}`;
  let html = IS_PROD && pageCache.get(key);
  if (!html) {
    html = hubForPath(req.path);
    if (IS_PROD) pageCache.set(key, html);
  }
  sendHtml(res, html);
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
  if (!mailer) console.log('SMTP not configured: contact submissions are not emailed (see /admin > Leads).');
  checkSetup();
});

// Prints whether the admin login and MongoDB are ready, so problems show up at startup.
async function checkSetup() {
  console.log(
    credentialsAreSet()
      ? 'Admin login: ready (/admin)'
      : 'Admin login: not set up. Set ADMIN_USERNAME and ADMIN_PASSWORD (12+ characters) in .env'
  );
  if (!process.env.MONGODB_URI) {
    console.log('MongoDB: not configured. Set MONGODB_URI in .env (the blog and analytics are off until then)');
    return;
  }
  try {
    const database = await db();
    await database.command({ ping: 1 });
    const published = await database.collection('posts').countDocuments({ status: 'published' });
    console.log(`MongoDB: connected to "${database.databaseName}" (${published} published posts)`);
  } catch (err) {
    const reason = safeDbError(err);
    console.log(`MongoDB: NOT connected. ${reason}`);
    if (/auth/i.test(reason)) console.log('  Check MONGODB_USER and MONGODB_PASS.');
    else if (/ENOTFOUND|querySrv|ECONNREFUSED|timed out|Server selection/i.test(reason)) {
      console.log("  Check the cluster address in MONGODB_URI, and that this server's IP is allowed in Atlas > Network Access.");
    }
  }
}
