// Admin API: /api/admin?action=...
// Everything except "login" and "me" needs the admin cookie. Changes must be JSON POSTs,
// which (with the SameSite=Strict cookie) stops other sites from sending them for you.
import { checkLogin, isAdmin, loginCookie, logoutCookie, credentialsAreSet, MIN_PASSWORD } from './auth.js';
import { listAll, getById, savePost, deletePost } from './posts.js';
import { saveImage } from './images.js';
import { renderMarkdown } from './blog.js';
import { analyticsReport } from './analytics.js';
import { safeDbError } from './db.js';

const wait = (ms) => new Promise((r) => setTimeout(r, ms));

// Failed logins per IP: after 10 in 15 minutes, that IP has to wait.
const failures = new Map();
const LOCK_WINDOW = 15 * 60 * 1000;
function tooManyFailures(ip) {
  const now = Date.now();
  const recent = (failures.get(ip) || []).filter((t) => now - t < LOCK_WINDOW);
  failures.set(ip, recent);
  return recent.length >= 10;
}
setInterval(() => {
  const now = Date.now();
  for (const [ip, times] of failures) if (times.every((t) => now - t >= LOCK_WINDOW)) failures.delete(ip);
}, LOCK_WINDOW).unref();

const postJson = (p) => ({
  id: String(p._id),
  title: p.title,
  slug: p.slug,
  summary: p.summary,
  body: p.body,
  cover: p.cover,
  coverAlt: p.coverAlt || '',
  status: p.status,
  publishedAt: p.publishedAt,
  updatedAt: p.updatedAt,
});

const needsDb = () => {
  if (!process.env.MONGODB_URI) {
    const err = new Error('The database is not connected yet. Set MONGODB_URI in .env and restart the server.');
    err.expose = true;
    throw err;
  }
};

function actions({ leads }) {
  return {
    async me(req, res) {
      res.json({ ok: true, admin: isAdmin(req), configured: credentialsAreSet(), database: Boolean(process.env.MONGODB_URI) });
    },

    async login(req, res, body) {
      if (!credentialsAreSet()) {
        return res.status(503).json({ ok: false, message: `Set ADMIN_USERNAME and ADMIN_PASSWORD (at least ${MIN_PASSWORD} characters) first.` });
      }
      if (tooManyFailures(req.ip)) {
        return res.status(429).json({ ok: false, message: 'Too many wrong attempts. Try again in 15 minutes.' });
      }
      if (!checkLogin(body.username, body.password)) {
        failures.get(req.ip).push(Date.now()); // tooManyFailures() has set the list
        await wait(1000); // slow down password guessing
        return res.status(401).json({ ok: false, message: 'Wrong username or password.' });
      }
      failures.delete(req.ip);
      res.set('Set-Cookie', loginCookie(req)).json({ ok: true });
    },

    async logout(req, res) {
      res.set('Set-Cookie', logoutCookie(req)).json({ ok: true });
    },

    async posts(req, res) {
      needsDb();
      res.json({ ok: true, posts: (await listAll()).map(postJson) });
    },

    async post(req, res) {
      needsDb();
      const post = await getById(String(req.query.id || ''));
      if (!post) return res.status(404).json({ ok: false, message: 'Post not found.' });
      res.json({ ok: true, post: postJson(post) });
    },

    async save(req, res, body) {
      needsDb();
      const { post, error } = await savePost(body);
      if (error) return res.status(400).json({ ok: false, message: error });
      res.json({ ok: true, post: postJson(post) });
    },

    async delete(req, res, body) {
      needsDb();
      if (!(await deletePost(String(body.id || '')))) return res.status(404).json({ ok: false, message: 'Post not found.' });
      res.json({ ok: true });
    },

    async upload(req, res, body) {
      needsDb();
      const { id, error } = await saveImage(body);
      if (error) return res.status(400).json({ ok: false, message: error });
      res.json({ ok: true, id, url: `/img/${id}` });
    },

    async analytics(req, res) {
      needsDb();
      const q = req.query;
      const report = await analyticsReport({ range: String(q.range || '30d'), tz: String(q.tz || 'UTC').slice(0, 60), filters: q });
      res.json({ ok: true, report });
    },

    async leads(req, res) {
      res.json({ ok: true, ...(await leads.list()) });
    },

    async preview(req, res, body) {
      res.json({ ok: true, html: renderMarkdown(body.body) });
    },
  };
}

const PUBLIC = new Set(['me', 'login']);
const READS = new Set(['me', 'posts', 'post', 'analytics', 'leads']);

export function adminHandler(options) {
  const ACTIONS = actions(options);
  return async function handleAdmin(req, res) {
    res.set('Cache-Control', 'no-store');
    const action = String(req.query.action || '');
    const run = Object.hasOwn(ACTIONS, action) ? ACTIONS[action] : null;
    if (!run) return res.status(404).json({ ok: false, message: 'Unknown action.' });

    const isRead = READS.has(action);
    if (req.method !== (isRead ? 'GET' : 'POST')) return res.status(405).json({ ok: false, message: 'Method not allowed.' });
    if (!isRead && !req.is('application/json')) return res.status(415).json({ ok: false, message: 'Send JSON.' });
    if (!PUBLIC.has(action) && !isAdmin(req)) return res.status(401).json({ ok: false, message: 'Please log in again.' });

    try {
      await run(req, res, isRead ? {} : req.body || {});
    } catch (err) {
      if (err.expose) return res.status(503).json({ ok: false, message: err.message });
      console.error(`Admin ${action} failed:`, safeDbError(err));
      res.status(500).json({ ok: false, message: 'Something went wrong. Try again.' });
    }
  };
}
