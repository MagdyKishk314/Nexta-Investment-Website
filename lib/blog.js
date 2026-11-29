// Public blog: /blog, /blog/<slug>, /blog/feed.xml, /api/posts (homepage strip), /img/<id>,
// /sitemap.xml and /robots.txt. Ported from the Dialkeepers site, in the Nexta layout.
import { Marked } from 'marked';
import { esc } from './layout.js';
import { page, SITE, ORG } from './page.js';
import { listPublished, getPublished, listForSitemap } from './posts.js';
import { getImage } from './images.js';
import { services } from './services.js';
import { safeDbError } from './db.js';

const PER_PAGE = 12;
// Public pages may be kept by a CDN for a minute, so new posts show up within about a minute.
const PUBLIC_CACHE = 'public, max-age=0, s-maxage=60, stale-while-revalidate=300';

// Post bodies are Markdown written in the admin. The post title is the page's only h1,
// so "#" and "##" are both section headings (h2); "###" and smaller stay as they are.
const markdown = new Marked({
  gfm: true,
  renderer: {
    heading({ tokens, depth }) {
      const level = Math.max(depth, 2);
      return `<h${level}>${this.parser.parseInline(tokens)}</h${level}>\n`;
    },
    // Raw HTML in a post is shown as text, so a post can never run scripts on the site.
    html({ text }) {
      return esc(text);
    },
    image({ href, title, text }) {
      const t = title ? ` title="${esc(title)}"` : '';
      return `<img src="${esc(href)}" alt="${esc(text)}"${t} loading="lazy" decoding="async">`;
    },
    link({ href, title, tokens }) {
      const inner = this.parser.parseInline(tokens);
      // Only web, mail, phone and on-site links. Anything else (javascript: etc.) becomes plain text.
      if (!/^(https?:|mailto:|tel:|\/|#)/i.test(href || '')) return inner;
      const t = title ? ` title="${esc(title)}"` : '';
      const external = /^https?:/i.test(href) && !href.startsWith(SITE);
      return `<a href="${esc(href)}"${t}${external ? ' rel="noopener"' : ''}>${inner}</a>`;
    },
  },
});

const stripTags = (html) =>
  html
    .replace(/<[^>]+>/g, '')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/\s+/g, ' ')
    .trim();
const anchor = (s) =>
  stripTags(s)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80)
    .replace(/-+$/, '') || 'section';

// Section headings get ids, so readers and Google can link straight to a section.
export function renderMarkdown(md) {
  const used = new Map();
  return markdown
    .parse(String(md || ''))
    // Tables scroll sideways on small screens instead of widening the page.
    .replace(/<table>/g, '<div class="table-scroll"><table>')
    .replace(/<\/table>/g, '</table></div>')
    .replace(/<h([23])>([\s\S]*?)<\/h\1>/g, (_, level, inner) => {
      let id = anchor(inner);
      const n = (used.get(id) || 0) + 1;
      used.set(id, n);
      if (n > 1) id += `-${n}`;
      return `<h${level} id="${id}">${inner}</h${level}>`;
    });
}

// A post's FAQ: a "## Frequently asked questions" (or "FAQ") section with each question as a "###" heading.
// It becomes FAQPage structured data, so search engines and AI answers can read the questions directly.
export function extractFaq(md) {
  const lines = String(md || '').split(/\r?\n/);
  const start = lines.findIndex((l) => /^#{1,2}\s+.*\b(faqs?|frequently asked|common questions)\b/i.test(l));
  if (start === -1) return [];
  const faq = [];
  let current = null;
  for (const line of lines.slice(start + 1)) {
    if (/^#{1,2}\s/.test(line)) break; // the next main section ends the FAQ
    const q = line.match(/^###\s+(.+)/);
    if (q) {
      current = { q: stripTags(markdown.parseInline(q[1])), a: [] };
      faq.push(current);
    } else if (current) {
      current.a.push(line);
    }
  }
  return faq.map(({ q, a }) => ({ q, a: stripTags(markdown.parse(a.join('\n'))) })).filter(({ q, a }) => q && a);
}

const isoDate = (d) => new Date(d).toISOString();
const niceDate = (d) => new Date(d).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC' });
const readMinutes = (md) => Math.max(1, Math.round(stripTags(markdown.parse(md || '')).split(' ').filter(Boolean).length / 230));

export function postCard(p, headingLevel = 3) {
  const media = p.cover
    ? `<img src="/img/${esc(p.cover)}" alt="" loading="lazy" decoding="async">`
    : `<img class="post-media-mark" src="/assets/logo-mark.svg" alt="" width="64" height="64">`;
  return `<li><article class="post-card">
  <div class="post-media${p.cover ? '' : ' post-media-empty'}">${media}</div>
  <div class="post-text">
    <p class="post-date"><time datetime="${isoDate(p.publishedAt)}">${niceDate(p.publishedAt)}</time></p>
    <h${headingLevel}><a href="/blog/${esc(p.slug)}">${esc(p.title)}</a></h${headingLevel}>
    <p>${esc(p.summary)}</p>
  </div>
</article></li>`;
}

const CTA = `  <section class="cta-band">
    <div class="container cta-inner">
      <div>
        <h2>Want more qualified leads?</h2>
        <p>Tell us your market and what makes a good lead. You can pay per lead or per hour.</p>
      </div>
      <a href="/#contact" class="btn btn-dark" data-track="Blog CTA: Talk to us">Talk to us</a>
    </div>
  </section>`;

const hero = (crumbs, title, lede, tag = 'section') => `  <${tag} class="page-hero blog-hero">
    <div class="container page-hero-inner">
      <nav class="breadcrumb" aria-label="Breadcrumb"><ol>${crumbs}</ol></nav>
      <h1>${esc(title)}</h1>
      ${lede ? `<p class="page-lead">${esc(lede)}</p>` : ''}
    </div>
  </${tag}>`;

const breadcrumbs = (items) => ({
  '@context': 'https://schema.org',
  '@type': 'BreadcrumbList',
  itemListElement: items.map(([name, path], i) => ({ '@type': 'ListItem', position: i + 1, name, item: SITE + path })),
});

const send = (res, status, html, cache = PUBLIC_CACHE) => res.status(status).set('Cache-Control', cache).type('html').send(html);

function unavailable(res, err) {
  console.error('Blog unavailable:', safeDbError(err));
  send(
    res,
    503,
    page({
      title: 'Blog | Nexta Investment',
      description: 'The Nexta Investment blog.',
      path: '/blog',
      noindex: true,
      body: hero('<li><a href="/">Home</a></li><li>Blog</li>', 'The blog is taking a short break.', 'Please try again in a few minutes.'),
    }),
    'no-store'
  );
}

function notFound(res) {
  send(
    res,
    404,
    page({
      title: 'Post not found | Nexta Investment',
      description: 'This post does not exist.',
      path: '/blog',
      noindex: true,
      body: `${hero('<li><a href="/">Home</a></li><li><a href="/blog">Blog</a></li>', 'We couldn’t find that post.', 'It may have been moved or removed.')}
  <section class="container section"><p><a class="btn btn-dark" href="/blog">See all posts</a></p></section>`,
    })
  );
}

const BLOG_DESCRIPTION = 'Guides on cold calling, lead generation and appointment setting for US real estate investors, contractors and B2B and B2C sales teams.';

async function blogIndex(req, res) {
  const n = Math.max(1, Math.min(1000, parseInt(req.query.page, 10) || 1));
  // Before the database is connected, the blog is simply empty.
  const { items, total } = process.env.MONGODB_URI ? await listPublished({ limit: PER_PAGE, skip: (n - 1) * PER_PAGE }) : { items: [], total: 0 };
  const pages = Math.max(1, Math.ceil(total / PER_PAGE));
  if (n > pages) return notFound(res);
  const path = n === 1 ? '/blog' : `/blog?page=${n}`;

  const list = items.length
    ? `<ul class="post-grid">${items.map((p) => postCard(p, 2)).join('\n')}</ul>`
    : `<p class="blog-empty">No posts yet. Check back soon.</p>`;
  const pager =
    pages > 1
      ? `<nav class="pager" aria-label="Blog pages">
  ${n > 1 ? `<a class="btn btn-ghost" href="${n === 2 ? '/blog' : `/blog?page=${n - 1}`}" rel="prev">Newer posts</a>` : '<span></span>'}
  <span>Page ${n} of ${pages}</span>
  ${n < pages ? `<a class="btn btn-ghost" href="/blog?page=${n + 1}" rel="next">Older posts</a>` : '<span></span>'}
</nav>`
      : '';

  send(
    res,
    200,
    page({
      title: n === 1 ? 'Cold Calling & Lead Generation Blog | Nexta Investment' : `Blog, page ${n} | Nexta Investment`,
      description: BLOG_DESCRIPTION,
      path,
      jsonLd: [
        { '@context': 'https://schema.org', '@type': 'Blog', '@id': `${SITE}/blog#blog`, name: 'Nexta Investment Blog', url: `${SITE}/blog`, description: BLOG_DESCRIPTION, publisher: ORG },
        breadcrumbs([['Home', '/'], ['Blog', '/blog']]),
      ],
      body: `${hero('<li><a href="/">Home</a></li><li>Blog</li>', 'Notes from the calling floor.', 'Practical guides on cold calling, lead qualification and appointment setting for the US market.')}

  <section class="container section" aria-labelledby="posts-title">
    <h2 class="sr-only" id="posts-title">Latest posts</h2>
    ${list}
    ${pager}
  </section>

${CTA}`,
    })
  );
}

// Service pages linked under a post, picked from words in the post's title and summary.
function relatedServicesFor(post) {
  const text = `${post.title} ${post.summary}`.toLowerCase();
  const hits = services.filter((s) => s.name.toLowerCase().split(/\s+/).filter((w) => w.length > 3 && !/lead|leads|setting|generation/.test(w)).some((w) => text.includes(w)));
  return (hits.length ? hits : services.filter((s) => ['real-estate-seller-leads', 'solar-appointment-setting', 'b2b-lead-generation'].includes(s.slug))).slice(0, 3);
}

async function blogPost(req, res, slug) {
  const post = process.env.MONGODB_URI ? await getPublished(slug) : null;
  if (!post) return notFound(res);
  const path = `/blog/${post.slug}`;
  const image = post.cover ? `${SITE}/img/${post.cover}` : undefined;
  const coverAlt = post.coverAlt || '';
  const cover = post.cover
    ? `<img class="post-cover" src="/img/${esc(post.cover)}" alt="${esc(coverAlt)}" width="1600" height="900" decoding="async" fetchpriority="high">`
    : '';
  const published = isoDate(post.publishedAt);
  const modified = isoDate(post.updatedAt || post.publishedAt);
  const words = stripTags(markdown.parse(post.body || '')).split(' ').filter(Boolean).length;
  const faq = extractFaq(post.body);
  const related = relatedServicesFor(post)
    .map((s) => `<li><a href="/services/${s.slug}" data-track="Blog related: ${esc(s.name)}">${esc(s.name)}</a></li>`)
    .join('');

  send(
    res,
    200,
    page({
      title: `${post.title} | Nexta Investment`,
      description: post.summary,
      path,
      type: 'article',
      image,
      imageAlt: coverAlt,
      meta: [
        ['article:published_time', published],
        ['article:modified_time', modified],
      ],
      jsonLd: [
        {
          '@context': 'https://schema.org',
          '@type': 'BlogPosting',
          '@id': `${SITE}${path}#post`,
          headline: post.title,
          description: post.summary,
          url: SITE + path,
          mainEntityOfPage: SITE + path,
          inLanguage: 'en',
          datePublished: published,
          dateModified: modified,
          wordCount: words,
          ...(image ? { image: { '@type': 'ImageObject', url: image, ...(coverAlt ? { caption: coverAlt } : {}) } } : {}),
          author: ORG,
          publisher: ORG,
          isPartOf: { '@id': `${SITE}/blog#blog` },
        },
        ...(faq.length >= 2
          ? [{ '@context': 'https://schema.org', '@type': 'FAQPage', '@id': `${SITE}${path}#faq`, mainEntity: faq.map(({ q, a }) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })) }]
          : []),
        breadcrumbs([['Home', '/'], ['Blog', '/blog'], [post.title, path]]),
      ],
      body: `<article aria-labelledby="post-title">
  <header class="page-hero blog-hero">
    <div class="container page-hero-inner">
      <nav class="breadcrumb" aria-label="Breadcrumb"><ol><li><a href="/">Home</a></li><li><a href="/blog">Blog</a></li></ol></nav>
      <h1 id="post-title">${esc(post.title)}</h1>
      <p class="page-lead">${esc(post.summary)}</p>
      <p class="post-meta"><time datetime="${published}">${niceDate(post.publishedAt)}</time> <span aria-hidden="true">&middot;</span> ${readMinutes(post.body)} min read</p>
    </div>
  </header>
  <div class="container section post-body">
    ${cover}
    <div class="prose">
${renderMarkdown(post.body)}
    </div>
    <aside class="post-aside" aria-label="Related services">
      <p class="section-kicker">Related services</p>
      <ul>${related}</ul>
    </aside>
    <p class="post-back"><a href="/blog"><span aria-hidden="true">&larr;</span> All posts</a></p>
  </div>
</article>

${CTA}`,
    })
  );
}

// GET /blog and /blog/:slug
export async function handleBlog(req, res) {
  try {
    if (req.params.slug) return await blogPost(req, res, String(req.params.slug));
    return await blogIndex(req, res);
  } catch (err) {
    return unavailable(res, err);
  }
}

// GET /api/posts?limit=3: the newest posts, for the strip on the homepage.
export async function handlePosts(req, res) {
  try {
    if (!process.env.MONGODB_URI) return res.set('Cache-Control', PUBLIC_CACHE).json({ posts: [] });
    const limit = Math.max(1, Math.min(12, parseInt(req.query.limit, 10) || 3));
    const { items } = await listPublished({ limit });
    res.set('Cache-Control', PUBLIC_CACHE).json({
      posts: items.map((p) => ({
        title: p.title,
        url: `/blog/${p.slug}`,
        summary: p.summary,
        cover: p.cover ? `/img/${p.cover}` : null,
        date: isoDate(p.publishedAt),
        dateText: niceDate(p.publishedAt),
      })),
    });
  } catch (err) {
    console.error('Posts unavailable:', safeDbError(err));
    res.status(503).set('Cache-Control', 'no-store').json({ posts: [] });
  }
}

// GET /img/:id. Images never change once uploaded, so they can be cached for a year.
export async function handleImage(req, res) {
  try {
    const image = await getImage(String(req.params.id || ''));
    if (!image) return res.status(404).type('text').send('Not found');
    res.set({
      'Content-Type': image.type,
      'Content-Length': image.bytes.length,
      'Cache-Control': 'public, max-age=31536000, immutable',
      'X-Content-Type-Options': 'nosniff',
    });
    res.end(image.bytes);
  } catch (err) {
    console.error('Image unavailable:', safeDbError(err));
    res.status(503).type('text').send('Unavailable');
  }
}

async function publishedSafe() {
  if (!process.env.MONGODB_URI) return [];
  try {
    return await listForSitemap();
  } catch (err) {
    console.error('Sitemap without posts:', safeDbError(err));
    return [];
  }
}

// GET /sitemap.xml: the fixed pages, every service page and every published post.
const PAGES_UPDATED = '2026-11-29';
export async function handleSitemap(req, res) {
  const posts = await publishedSafe();
  const fixed = [
    ['/', 'weekly', '1.0'],
    ...services.map((s) => [`/services/${s.slug}`, 'monthly', '0.8']),
    ['/team', 'monthly', '0.5'],
    ['/blog', 'weekly', '0.7'],
    ['/privacy', 'yearly', '0.2'],
  ];
  const urls = [
    ...fixed.map(([p, freq, pri]) => `  <url><loc>${SITE}${p}</loc><lastmod>${PAGES_UPDATED}</lastmod><changefreq>${freq}</changefreq><priority>${pri}</priority></url>`),
    ...posts.map((p) => `  <url><loc>${SITE}/blog/${esc(p.slug)}</loc><lastmod>${isoDate(p.updatedAt).slice(0, 10)}</lastmod><changefreq>monthly</changefreq><priority>0.6</priority></url>`),
  ];
  res
    .status(200)
    .set('Cache-Control', PUBLIC_CACHE)
    .type('application/xml')
    .send(`<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join('\n')}\n</urlset>\n`);
}

// GET /blog/feed.xml: RSS for readers and anyone who wants new posts automatically.
export async function handleFeed(req, res) {
  try {
    const { items } = process.env.MONGODB_URI ? await listPublished({ limit: 20 }) : { items: [] };
    const entries = items
      .map(
        (p) => `    <item>
      <title>${esc(p.title)}</title>
      <link>${SITE}/blog/${esc(p.slug)}</link>
      <guid>${SITE}/blog/${esc(p.slug)}</guid>
      <pubDate>${new Date(p.publishedAt).toUTCString()}</pubDate>
      <description>${esc(p.summary)}</description>
    </item>`
      )
      .join('\n');
    res
      .set('Cache-Control', PUBLIC_CACHE)
      .type('application/rss+xml')
      .send(`<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0">
  <channel>
    <title>Nexta Investment Blog</title>
    <link>${SITE}/blog</link>
    <description>${esc(BLOG_DESCRIPTION)}</description>
    <language>en</language>
${entries}
  </channel>
</rss>
`);
  } catch (err) {
    console.error('Feed unavailable:', safeDbError(err));
    res.status(503).type('text').send('Unavailable');
  }
}

// GET /robots.txt
export function handleRobots(req, res) {
  res.type('text').set('Cache-Control', PUBLIC_CACHE).send(`User-agent: *\nDisallow: /admin\nDisallow: /api/\n\nSitemap: ${SITE}/sitemap.xml\n`);
}
