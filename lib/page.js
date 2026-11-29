// The document shell for pages built in code (the blog): head, header, footer and scripts.
import { header, footer, esc } from './layout.js';

// Changes on every restart, so browsers fetch fresh CSS/JS after a deploy.
export const ASSET_VERSION = Date.now().toString(36);

// The public address, for canonical links, sitemaps and social cards. Set SITE_URL once the domain is live.
export const SITE = (process.env.SITE_URL || 'https://nextainvestment.com').replace(/\/+$/, '');

export const ORG = { '@type': 'Organization', '@id': `${SITE}/#org`, name: 'Nexta Investment', url: `${SITE}/`, email: 'sales@nextainvestment.com' };

export const jsonLdTags = (list) =>
  list.map((o) => `  <script type="application/ld+json">${JSON.stringify(o).replace(/</g, '\\u003c')}</script>`).join('\n');

export function page({ title, description, path, body, jsonLd = [], noindex = false, type = 'website', image, imageAlt, meta = [] }) {
  const url = SITE + path;
  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${esc(title)}</title>
  <meta name="description" content="${esc(description)}">
${noindex ? '  <meta name="robots" content="noindex">\n' : `  <link rel="canonical" href="${esc(url)}">\n`}  <meta name="theme-color" content="#1F2933">
  <meta property="og:type" content="${type}">
  <meta property="og:site_name" content="Nexta Investment">
  <meta property="og:title" content="${esc(title)}">
  <meta property="og:description" content="${esc(description)}">
  <meta property="og:url" content="${esc(url)}">
${image ? `  <meta property="og:image" content="${esc(image)}">\n  <meta name="twitter:card" content="summary_large_image">\n` : ''}${imageAlt ? `  <meta property="og:image:alt" content="${esc(imageAlt)}">\n` : ''}${meta.map(([k, v]) => `  <meta property="${esc(k)}" content="${esc(v)}">\n`).join('')}  <link rel="alternate" type="application/rss+xml" title="Nexta Investment blog" href="/blog/feed.xml">
  <link rel="icon" href="/assets/logo-mark.svg" type="image/svg+xml">
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Montserrat:wght@500;700;800&amp;family=Source+Sans+3:wght@400;600&amp;display=swap">
  <link rel="stylesheet" href="/css/styles.css?v=${ASSET_VERSION}">
${jsonLdTags(jsonLd)}
</head>
<body id="top">
<a class="skip-link" href="#main">Skip to content</a>

${header(path)}

<main id="main">
${body}
</main>

${footer()}

<script src="/js/main.js?v=${ASSET_VERSION}"></script>
<script src="/js/track.js?v=${ASSET_VERSION}" defer></script>
</body>
</html>
`;
}
