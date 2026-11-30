// Plain-text views of the site for AI assistants and crawlers:
//   /llms.txt       a short map of the site (the llmstxt.org format)
//   /llms-full.txt  every fact on the site in one Markdown file: services, FAQs, pricing, contact
//   /robots.txt     lets search and AI crawlers in, keeps them out of /admin and /api
// Everything is built from lib/services.js, the hub pages and the homepage FAQ, so it can't drift from the pages.
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { categories, servicesInCategory } from './services.js';
import { hubFaq } from './hub-page.js';
import { SITE } from './page.js';
import { listPublished } from './posts.js';
import { safeDbError } from './db.js';

const VIEWS = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'views');
const CACHE = 'public, max-age=3600';

const ABOUT = `Nexta Investment (also written "Nexta Investments", or just "Nexta") is a lead generation company that runs outbound cold calling campaigns for businesses in the United States. Its agents call prospects, qualify them against the client's criteria, set sales appointments and can close deals on the client's behalf.`;

const FACTS = [
  'Agents: at least four years of cold calling experience and C2-level English (the highest level on the CEFR scale).',
  'Quality: every lead is qualified twice after the call, first by AI and then by a human lead disposition specialist. Only leads that pass both checks reach the client.',
  'Dialers: ReadyMode and CallTools.',
  'Delivery: directly into the client\'s CRM, or a shared sheet if preferred.',
  'Pricing: pay per lead (for each qualified lead) or pay per hour (for agent calling time).',
  'Compliance: call lists are scrubbed against Do Not Call records and opt-outs are handled in the dialer.',
  'Market: United States.',
  'Contact: sales@nextainvestment.com, +20 100 816 2680, or the contact form at ' + `${SITE}/#contact`,
];

// The homepage FAQ, read from its structured data so this file always matches the page.
async function homeFaq() {
  try {
    const html = await readFile(path.join(VIEWS, 'index.html'), 'utf8');
    for (const [, json] of html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)) {
      const data = JSON.parse(json);
      if (data['@type'] === 'FAQPage') return data.mainEntity.map((q) => [q.name, q.acceptedAnswer.text]);
    }
  } catch (err) {
    console.error('llms: could not read the homepage FAQ:', err.message);
  }
  return [];
}

async function posts() {
  if (!process.env.MONGODB_URI) return [];
  try {
    return (await listPublished({ limit: 50 })).items;
  } catch (err) {
    console.error('llms: posts unavailable:', safeDbError(err));
    return [];
  }
}

const faqMd = (list) => list.map(([q, a]) => `### ${q}\n\n${a}`).join('\n\n');

export async function handleLlms(_req, res) {
  const lines = [`# Nexta Investment`, '', `> ${ABOUT}`, '', ...FACTS.map((f) => `- ${f}`), ''];
  lines.push('## Services', '');
  for (const c of categories) {
    if (c.hub) lines.push(`- [${c.hub.name.replace(/^./, (x) => x.toUpperCase())} (overview)](${SITE}${c.hub.path}): all ${c.name.toLowerCase()} services in one place`);
    for (const s of servicesInCategory(c.id)) lines.push(`- [${s.name}](${SITE}/services/${s.slug}): ${s.description}`);
  }
  lines.push('', '## Company', '', `- [Home](${SITE}/): services, agents, lead qualification, pricing, FAQ and contact form`, `- [Team](${SITE}/team): the partners behind Nexta Investment`, `- [Blog](${SITE}/blog): guides on cold calling and lead generation`, `- [Privacy policy](${SITE}/privacy)`);
  const list = await posts();
  if (list.length) {
    lines.push('', '## Blog posts', '');
    for (const p of list) lines.push(`- [${p.title}](${SITE}/blog/${p.slug}): ${p.summary || ''}`.trim());
  }
  lines.push('', '## Optional', '', `- [Full site text](${SITE}/llms-full.txt): every service, FAQ and fact in one file`, `- [Sitemap](${SITE}/sitemap.xml)`);
  res.set('Cache-Control', CACHE).type('text/markdown; charset=utf-8').send(lines.join('\n') + '\n');
}

export async function handleLlmsFull(_req, res) {
  const out = [`# Nexta Investment: lead generation by cold calling`, '', ABOUT, '', `Website: ${SITE}/`, '', '## Key facts', '', ...FACTS.map((f) => `- ${f}`), ''];
  for (const c of categories) {
    out.push(`## ${c.name} services`, '');
    if (c.hub) out.push(`Overview: ${SITE}${c.hub.path}`, '');
    for (const s of servicesInCategory(c.id)) {
      out.push(`### ${s.name}`, '', `URL: ${SITE}/services/${s.slug}`, '', s.lead, '', 'What\'s included:', '', ...s.included.map(([t, d]) => `- ${t}: ${d}`), '');
      for (const [q, a] of s.faq) out.push(`**${q}** ${a}`, '');
    }
    const hf = hubFaq(c.id);
    if (hf.length) out.push(`### ${c.hub.name.replace(/^./, (x) => x.toUpperCase())}: questions`, '', faqMd(hf), '');
  }
  out.push('## Frequently asked questions', '', faqMd(await homeFaq()), '');
  const list = await posts();
  if (list.length) {
    out.push('## Blog posts', '');
    for (const p of list) out.push(`- [${p.title}](${SITE}/blog/${p.slug}): ${p.summary || ''}`);
    out.push('');
  }
  res.set('Cache-Control', CACHE).type('text/markdown; charset=utf-8').send(out.join('\n'));
}

// Search engines and AI crawlers named explicitly, so the site's intent is clear. A named group
// replaces the * group for that bot, so each one repeats the same rules.
const BOTS = ['Googlebot', 'Bingbot', 'GPTBot', 'OAI-SearchBot', 'ChatGPT-User', 'ClaudeBot', 'Claude-SearchBot', 'Claude-User', 'PerplexityBot', 'Perplexity-User', 'Google-Extended', 'Applebot', 'Applebot-Extended', 'DuckDuckBot', 'CCBot', 'meta-externalagent'];

export function handleRobots(_req, res) {
  const rules = 'Allow: /\nDisallow: /admin\nDisallow: /api/\n';
  const body = `# Nexta Investment. Search engines and AI assistants are welcome.\n# Site summary for AI: ${SITE}/llms.txt\n\nUser-agent: *\n${rules}\n${BOTS.map((b) => `User-agent: ${b}`).join('\n')}\n${rules}\nSitemap: ${SITE}/sitemap.xml\n`;
  res.type('text').set('Cache-Control', CACHE).send(body);
}
