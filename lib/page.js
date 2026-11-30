// The document shell for pages built in code (the blog): head, header, footer and scripts.
import { header, footer, esc } from './layout.js';

// Changes on every restart, so browsers fetch fresh CSS/JS after a deploy.
export const ASSET_VERSION = Date.now().toString(36);

// The public address, for canonical links, sitemaps and social cards. Set SITE_URL once the domain is live.
export const SITE = (process.env.SITE_URL || 'https://nextainvestment.com').replace(/\/+$/, '');

// The company, as search engines and AI assistants should understand it. alternateName covers
// the common misspelling ("Nexta Investments") and the short name, so searches for either find us.
export const OG_IMAGE = `${SITE}/assets/og-image.png`;
const SAME_AS = (process.env.SAME_AS || '').split(',').map((s) => s.trim()).filter((s) => /^https:\/\//.test(s));
export const ORG = {
  '@type': 'Organization',
  '@id': `${SITE}/#org`,
  name: 'Nexta Investment',
  alternateName: ['Nexta Investments', 'Nexta', 'NextaInvestment'],
  url: `${SITE}/`,
  logo: { '@type': 'ImageObject', url: `${SITE}/assets/logo-512.png`, width: 512, height: 512 },
  image: OG_IMAGE,
  slogan: 'Growth, one call at a time.',
  description: 'Nexta Investment is a lead generation company that runs cold calling campaigns for US businesses: qualified leads, sales appointment setting and deal closing for real estate, solar and roofing contractors, B2B, B2C and phone surveys.',
  email: 'sales@nextainvestment.com',
  telephone: '+20 100 816 2680',
  areaServed: { '@type': 'Country', name: 'United States' },
  knowsAbout: ['Lead generation', 'Real estate lead generation', 'Cold calling', 'Appointment setting', 'Motivated seller leads', 'Solar appointment setting', 'Roofing appointment setting', 'B2B lead generation', 'Phone surveys'],
  contactPoint: { '@type': 'ContactPoint', contactType: 'sales', email: 'sales@nextainvestment.com', telephone: '+20 100 816 2680', areaServed: 'US', availableLanguage: 'English' },
  ...(SAME_AS.length ? { sameAs: SAME_AS } : {}),
};

export const WEBSITE = {
  '@type': 'WebSite',
  '@id': `${SITE}/#website`,
  url: `${SITE}/`,
  name: 'Nexta Investment',
  alternateName: ['Nexta Investments', 'Nexta'],
  inLanguage: 'en-US',
  publisher: { '@id': `${SITE}/#org` },
};

const escAttr = (s) => String(s).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');

// Canonical link, social card and icon tags shared by every page.
export function seoTags(path, { noindex = false, image, imageAlt } = {}) {
  const url = SITE + path;
  const img = image || OG_IMAGE;
  const alt = image ? imageAlt : 'Nexta Investment: lead generation by cold calling for the US market';
  return [
    noindex ? '<meta name="robots" content="noindex">' : `<link rel="canonical" href="${escAttr(url)}">`,
    '<meta property="og:site_name" content="Nexta Investment">',
    '<meta property="og:locale" content="en_US">',
    `<meta property="og:url" content="${escAttr(url)}">`,
    `<meta property="og:image" content="${escAttr(img)}">`,
    ...(image ? [] : ['<meta property="og:image:width" content="1200">', '<meta property="og:image:height" content="630">']),
    ...(alt ? [`<meta property="og:image:alt" content="${escAttr(alt)}">`] : []),
    '<meta name="twitter:card" content="summary_large_image">',
    '<link rel="apple-touch-icon" href="/assets/apple-touch-icon.png">',
  ].map((t) => `  ${t}`).join('\n');
}

export const jsonLdTags = (list) =>
  list.map((o) => `  <script type="application/ld+json">${JSON.stringify(o).replace(/</g, '\\u003c')}</script>`).join('\n');

export function page({ title, description, path, body, jsonLd = [], noindex = false, type = 'website', image, imageAlt, meta = [] }) {
  return `<!doctype html>
<html lang="en-US">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${esc(title)}</title>
  <meta name="description" content="${esc(description)}">
${seoTags(path, { noindex, image, imageAlt })}
  <meta name="theme-color" content="#1F2933">
  <meta property="og:type" content="${type}">
  <meta property="og:title" content="${esc(title)}">
  <meta property="og:description" content="${esc(description)}">
${meta.map(([k, v]) => `  <meta property="${esc(k)}" content="${esc(v)}">\n`).join('')}  <link rel="alternate" type="application/rss+xml" title="Nexta Investment blog" href="/blog/feed.xml">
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
