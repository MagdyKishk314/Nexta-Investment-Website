// Renders one service landing page from its entry in lib/services.js.
import { categoriesById, categories, servicesInCategory } from './services.js';
import { header, footer, esc } from './layout.js';
import { SITE, ORG, seoTags } from './page.js';

export const ARROW = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg>';
const CHECK = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="m5 12 5 5 9-10"/></svg>';

// Wording of the "checked twice" flow for each kind of result.
const QUALIFY = {
  lead: {
    title: 'Every lead is qualified twice.',
    intro: 'A lead only reaches you after it passes two separate checks: one by AI, and one by a human lead disposition specialist.',
    first: ['Agent qualifies on the call', 'The agent confirms each of your qualification points with the prospect.'],
    last: ['Delivered to your CRM', 'The lead lands directly in your CRM, ready for your team.'],
  },
  appointment: {
    title: 'Every appointment is checked twice.',
    intro: 'An appointment only reaches your calendar after it passes two separate checks: one by AI, and one by a human lead disposition specialist.',
    first: ['Agent qualifies and books', 'The agent confirms your criteria and books the homeowner into an open slot.'],
    last: ['On your calendar', 'The appointment and the homeowner\u2019s answers land in your CRM.'],
  },
  buyer: {
    title: 'Every buyer is checked twice.',
    intro: 'A buyer only reaches you after two separate checks: one by AI, and one by a human lead disposition specialist.',
    first: ['Agent presents your deal', 'The agent presents the deal and confirms the buyer\u2019s criteria and timeline.'],
    last: ['Delivered to your CRM', 'Interested buyers land in your CRM, ready for your dispo team.'],
  },
  response: {
    title: 'Every response is checked twice.',
    intro: 'Survey responses are reviewed twice before they reach you: once by AI, and once by a human specialist.',
    first: ['Agent runs the survey', 'The agent asks your questions word for word and records each answer.'],
    last: ['Delivered to you', 'Checked responses land in your CRM or shared sheet.'],
  },
};

const SHARED_FAQ = [
  ['Who will be making the calls?', 'Agents with at least four years of cold calling experience and C2-level English, the highest level on the international English scale.'],
  ['How do you charge?', 'You can pay per lead or pay per hour. Tell us about your campaign and we will help you choose the model that fits.'],
  ['Which dialers do you use?', 'We run our campaigns on ReadyMode and CallTools, two professional cold calling dialers, and connect them directly into your CRM.'],
];

export function qualificationSection(kind) {
  const q = QUALIFY[kind];
  if (!q) return '';
  return `
  <section class="container section qualification" aria-labelledby="qualification-title">
    <div class="section-head">
      <p class="section-kicker">Quality</p>
      <h2 id="qualification-title">${q.title}</h2>
      <p>${q.intro}</p>
    </div>
    <ol class="qual-flow">
      <li class="qual-step">
        <span class="qual-num" aria-hidden="true">1</span>
        <h3>${q.first[0]}</h3>
        <p>${q.first[1]}</p>
      </li>
      <li class="qual-step qual-check">
        <span class="qual-num" aria-hidden="true">2</span>
        <span class="qual-tag">Check 1</span>
        <h3>AI review</h3>
        <p>AI reviews the call against your criteria and flags anything that doesn\u2019t match.</p>
      </li>
      <li class="qual-step qual-check">
        <span class="qual-num" aria-hidden="true">3</span>
        <span class="qual-tag">Check 2</span>
        <h3>Lead disposition specialist</h3>
        <p>A human specialist reviews the result and confirms it before it is released.</p>
      </li>
      <li class="qual-step qual-done">
        <span class="qual-num" aria-hidden="true">${CHECK}</span>
        <h3>${q.last[0]}</h3>
        <p>${q.last[1]}</p>
      </li>
    </ol>
  </section>
`;
}

function relatedServices(service) {
  let related = servicesInCategory(service.category).filter((s) => s.slug !== service.slug);
  let title = `More ${categoriesById.get(service.category).name} services`;
  if (related.length === 0) {
    related = categories.filter((c) => c.id !== service.category).map((c) => servicesInCategory(c.id)[0]).slice(0, 3);
    title = 'Explore more services';
  }
  const cards = related
    .slice(0, 4)
    .map(
      (s) => `      <a class="service-link" href="/services/${s.slug}"><span class="service-link-cat">${esc(categoriesById.get(s.category).name)}</span><span class="service-link-title">${esc(s.name)}</span><span class="service-link-desc">${esc(s.h1)}</span><span class="service-link-more" aria-hidden="true">Learn more${ARROW}</span></a>`
    )
    .join('\n');
  return `
  <section class="container section" aria-labelledby="more-title">
    <h2 id="more-title" class="more-title">${title}</h2>
    <div class="service-links">
${cards}
    </div>
  </section>
`;
}

const pricingLink = (model) => `/?pricing=${encodeURIComponent(model)}#contact`;

export function pricingSection() {
  return `
  <section class="section-cloud" aria-labelledby="pricing-title">
    <div class="container section pricing">
      <div class="section-head">
        <p class="section-kicker">Pricing</p>
        <h2 id="pricing-title">Two ways to pay. You choose.</h2>
        <p>Pick the model that fits your campaign. Not sure which one is right? We will help you decide.</p>
      </div>
      <div class="price-cards">
        <article class="price-card price-card-on-cloud">
          <h3>Pay per lead</h3>
          <p class="price-summary">You pay for each qualified result we deliver.</p>
          <a href="${pricingLink('Pay per lead')}" class="btn btn-dark btn-arrow">Ask about pay per lead${ARROW}</a>
        </article>
        <article class="price-card price-card-on-cloud">
          <h3>Pay per hour</h3>
          <p class="price-summary">You pay for the hours our agents spend calling on your campaign.</p>
          <a href="${pricingLink('Pay per hour')}" class="btn btn-dark btn-arrow">Ask about pay per hour${ARROW}</a>
        </article>
      </div>
    </div>
  </section>
`;
}

export function servicePage(service, { assetVersion }) {
  const cat = categoriesById.get(service.category);
  const path = `/services/${service.slug}`;
  const faqs = [...service.faq, ...SHARED_FAQ];

  const ld = [
    {
      '@context': 'https://schema.org',
      '@type': 'Service',
      name: service.name,
      serviceType: service.name,
      category: cat.name,
      description: service.description,
      url: SITE + path,
      provider: { '@id': ORG['@id'], '@type': 'Organization', name: ORG.name, url: ORG.url },
      areaServed: { '@type': 'Country', name: 'United States' },
    },
    {
      '@context': 'https://schema.org',
      '@type': 'FAQPage',
      mainEntity: faqs.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })),
    },
    {
      '@context': 'https://schema.org',
      '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'Home', item: `${SITE}/` },
        { '@type': 'ListItem', position: 2, name: cat.hub ? cat.hub.name : cat.name, ...(cat.hub ? { item: SITE + cat.hub.path } : {}) },
        { '@type': 'ListItem', position: 3, name: service.name, item: SITE + path },
      ],
    },
  ]
    .map((o) => `  <script type="application/ld+json">${JSON.stringify(o).replace(/</g, '\\u003c')}</script>`)
    .join('\n');

  const included = service.included
    .map(([t, d]) => `      <article class="card"><h3>${esc(t)}</h3><p>${esc(d)}</p></article>`)
    .join('\n');
  const faqHtml = faqs
    .map(([q, a], i) => `      <details class="faq-item"${i === 0 ? ' open' : ''}><summary>${esc(q)}</summary><p>${esc(a)}</p></details>`)
    .join('\n');

  return `<!doctype html>
<html lang="en-US">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${esc(service.title)} | Nexta Investment</title>
  <meta name="description" content="${esc(service.description)}">
${seoTags(path)}
  <meta name="theme-color" content="#1F2933">
  <meta property="og:type" content="website">
  <meta property="og:title" content="${esc(service.name)} | Nexta Investment">
  <meta property="og:description" content="${esc(service.description)}">
  <link rel="icon" href="/assets/logo-mark.svg" type="image/svg+xml">
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Montserrat:wght@500;700;800&amp;family=Source+Sans+3:wght@400;600&amp;display=swap">
  <link rel="stylesheet" href="/css/styles.css?v=${assetVersion}">
${ld}
</head>
<body id="top">
<a class="skip-link" href="#main">Skip to content</a>

${header(path)}

<main id="main">
  <section class="page-hero">
    <div class="container page-hero-inner">
      <nav class="breadcrumb" aria-label="Breadcrumb">
        <ol><li><a href="/">Home</a></li><li><a href="/#services">Services</a></li><li>${cat.hub ? `<a href="${cat.hub.path}">${esc(cat.name)}</a>` : esc(cat.name)}</li></ol>
      </nav>
      <h1>${esc(service.h1)}</h1>
      <p class="page-lead">${esc(service.lead)}</p>
      <div class="hero-actions">
        <a href="/#contact" class="btn btn-sky btn-arrow">Start your ${esc(service.name.toLowerCase().includes('survey') ? 'survey' : 'campaign')}${ARROW}</a>
        <a href="#included" class="btn btn-outline">What's included</a>
      </div>
    </div>
  </section>

  <section id="included" class="container section services" aria-labelledby="included-title">
    <div class="section-head">
      <p class="section-kicker">${esc(service.name)}</p>
      <h2 id="included-title">What's included</h2>
    </div>
    <div class="cards cards-2">
${included}
    </div>
  </section>

  <section class="agents" aria-labelledby="agents-title">
    <div class="container section agents-inner">
      <div class="agents-copy">
        <p class="section-kicker">Our agents</p>
        <h2 id="agents-title">Experienced callers on every campaign.</h2>
        <p>Every Nexta agent has at least four years of cold calling experience and C2-level English. Calls run on ReadyMode and CallTools and connect directly into your CRM.</p>
      </div>
      <dl class="agent-facts">
        <div class="agent-fact">
          <dt>Cold calling experience</dt>
          <dd><span class="fact-value">4+ years</span><span class="fact-note">Minimum experience for every agent on your campaign.</span></dd>
        </div>
        <div class="agent-fact">
          <dt>English proficiency</dt>
          <dd><span class="fact-value">C2</span><span class="fact-note">The highest level on the international (CEFR) English scale.</span></dd>
        </div>
      </dl>
    </div>
  </section>
${qualificationSection(service.qualify)}
${pricingSection()}
  <section class="container section split section-flush-bottom" aria-labelledby="faq-title">
    <div class="split-head">
      <p class="section-kicker">FAQ</p>
      <h2 id="faq-title">${esc(service.name)} questions</h2>
    </div>
    <div class="split-body">
${faqHtml}
    </div>
  </section>
${relatedServices(service)}
  <section class="cta-band">
    <div class="container cta-inner">
      <div>
        <h2>Ready to get started?</h2>
        <p>Tell us your market and what makes a good result, and we will get back to you.</p>
      </div>
      <a href="/#contact" class="btn btn-dark">Talk to us</a>
    </div>
  </section>
</main>

${footer()}

<script src="/js/main.js?v=${assetVersion}"></script>
<script src="/js/track.js?v=${assetVersion}" defer></script>
</body>
</html>
`;
}
