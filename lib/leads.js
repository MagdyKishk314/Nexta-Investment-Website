// Contact form messages. Always appended to data/contact-submissions.jsonl; also saved in
// MongoDB when it is set up, so they survive a redeploy and show in /admin with where the
// visitor came from (matched through the analytics visit id the form sends along).
import { appendFile, mkdir, readFile } from 'node:fs/promises';
import path from 'node:path';
import { db, safeDbError } from './db.js';

const SID_RE = /^[a-f0-9-]{16,40}$/i;

export function leadStore(file) {
  async function save(record) {
    await mkdir(path.dirname(file), { recursive: true });
    await appendFile(file, JSON.stringify(record) + '\n', 'utf8');
    if (!process.env.MONGODB_URI) return;
    try {
      const { ip, ...doc } = record; // the IP stays in the local file only, for abuse checks
      await (await db()).collection('leads').insertOne({ ...doc, receivedAt: new Date(record.receivedAt) });
    } catch (err) {
      console.error('Lead not saved to MongoDB (kept in the file):', safeDbError(err));
    }
  }

  async function fromFile() {
    let text = '';
    try {
      text = await readFile(file, 'utf8');
    } catch (err) {
      if (err.code === 'ENOENT') return [];
      throw err;
    }
    return text
      .split('\n')
      .filter(Boolean)
      .map((line) => {
        try {
          const { ip, ...rest } = JSON.parse(line);
          return rest;
        } catch {
          return null;
        }
      })
      .filter(Boolean)
      .reverse();
  }

  // Newest first, with the visit's source, campaign and pages when the visit was tracked.
  async function list(limit = 500) {
    if (!process.env.MONGODB_URI) return { leads: (await fromFile()).slice(0, limit), source: 'file' };
    const d = await db();
    const leads = await d.collection('leads').find({}, { projection: { _id: 0 } }).sort({ receivedAt: -1 }).limit(limit).toArray();
    const sids = [...new Set(leads.map((l) => l.sid).filter((s) => SID_RE.test(s || '')))];
    if (sids.length) {
      const views = await d
        .collection('events')
        .find({ sid: { $in: sids }, type: 'pageview' }, { projection: { _id: 0, sid: 1, t: 1, path: 1, src: 1, utm: 1, country: 1, device: 1 } })
        .sort({ t: 1 })
        .toArray();
      const visits = new Map();
      for (const v of views) {
        const visit = visits.get(v.sid) || { source: v.src || 'Direct', campaign: v.utm?.campaign || '', landing: v.path, country: v.country, device: v.device, pages: [] };
        if (visit.pages[visit.pages.length - 1] !== v.path) visit.pages.push(v.path);
        visits.set(v.sid, visit);
      }
      for (const l of leads) if (visits.has(l.sid)) l.visit = visits.get(l.sid);
    }
    for (const l of leads) delete l.sid;
    return { leads, source: 'database' };
  }

  return { save, list };
}

export const cleanSid = (v) => (typeof v === 'string' && SID_RE.test(v.trim()) ? v.trim() : undefined);
