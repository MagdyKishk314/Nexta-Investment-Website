// Overview page for a service category, e.g. /real-estate-lead-generation. It targets the broad search
// ("real estate lead generation") and links to each service page in the category.
import { categories, categoriesById, servicesInCategory } from './services.js';
import { esc } from './layout.js';
import { page, SITE, ORG } from './page.js';
import { ARROW, qualificationSection, pricingSection } from './service-page.js';

// Page copy per category with a hub. Facts must match the service pages and the homepage.
const HUBS = {
  'real-estate': {
    title: 'Real Estate Lead Generation Services by Cold Calling | Nexta Investment',
    description:
      'Real estate lead generation by cold calling: motivated seller leads, listing leads for agents, closers and cash buyers for your deals. Qualified twice and sent to your CRM.',
    kicker: 'Real estate lead generation',
    h1: 'Real estate lead generation by cold calling.',
    lead: 'Nexta Investment cold calls property owners, homeowners and cash buyers in the US markets you choose. Investors, wholesalers and agents get qualified seller leads, listing leads and buyers, checked twice and sent straight to their CRM.',
    audienceTitle: 'Who we generate real estate leads for',
    audience: [
      ['Real estate investors and wholesalers', 'Motivated seller leads from owners open to selling, with their motivation, timeline and price expectations confirmed on the call.'],
      ['Real estate agents and brokerages', 'Homeowners in your farm area who are thinking about listing, ready for a listing appointment.'],
      ['Teams with more leads than closers', 'Closers who work your qualified seller leads through to a signed contract.'],
      ['Wholesalers with contracts to assign', 'Cash buyers and investors called for your deals, so contracts reach the right buyer before they expire.'],
    ],
    faq: [
      ['What is real estate lead generation?', 'Real estate lead generation is finding property owners, homeowners or buyers who are ready to act and passing them to your team. Nexta Investment does it by cold calling: our agents call the people in the markets you choose, qualify them against your criteria and deliver the ones who are a real opportunity.'],
      ['What kinds of real estate leads do you generate?', 'Motivated seller leads for investors and wholesalers, listing leads for agents and brokerages, and interested cash buyers for your deals. We can also close your seller leads for you.'],
      ['How are real estate leads qualified?', 'Before the campaign we agree your criteria, for example motivation, timeline, price expectations and property condition. Agents confirm each point on the call, then every lead is reviewed by AI and by a human lead disposition specialist before it reaches you.'],
      ['Which markets can you call?', 'Any US markets you choose. We follow the calling-hour rules of each state and scrub lists against Do Not Call records.'],
      ['How do I receive my real estate leads?', 'We connect directly into your CRM, so leads arrive where your acquisitions or listing team already works. A shared sheet is also possible.'],
      ['How much does real estate lead generation cost?', 'You can pay per lead, for each qualified lead we deliver, or pay per hour, for the time our agents spend calling. Tell us about your market and we will help you choose.'],
    ],
  },
};

export const hubPaths = categories.filter((c) => c.hub && HUBS[c.id]).map((c) => c.hub.path);

export function hubForPath(path) {
  const cat = categories.find((c) => c.hub?.path === path && HUBS[c.id]);
  return cat ? hubPage(cat) : null;
}

export const hubFaq = (catId) => HUBS[catId]?.faq || [];

function hubPage(cat) {
  const h = HUBS[cat.id];
  const path = cat.hub.path;
  const list = servicesInCategory(cat.id);

  const cards = list
    .map(
      (s) => `      <a class="service-link" href="/services/${s.slug}"><span class="service-link-cat">${esc(categoriesById.get(s.category).name)}</span><span class="service-link-title">${esc(s.name)}</span><span class="service-link-desc">${esc(s.description)}</span><span class="service-link-more" aria-hidden="true">Learn more${ARROW}</span></a>`
    )
    .join('\n');
  const audience = h.audience.map(([t, d]) => `      <article class="card"><h3>${esc(t)}</h3><p>${esc(d)}</p></article>`).join('\n');
  const faqHtml = h.faq
    .map(([q, a], i) => `      <details class="faq-item"${i === 0 ? ' open' : ''}><summary>${esc(q)}</summary><p>${esc(a)}</p></details>`)
    .join('\n');

  const body = `  <section class="page-hero">
    <div class="container page-hero-inner">
      <nav class="breadcrumb" aria-label="Breadcrumb">
        <ol><li><a href="/">Home</a></li><li><a href="/#services">Services</a></li><li>${esc(cat.name)}</li></ol>
      </nav>
      <h1>${esc(h.h1)}</h1>
      <p class="page-lead">${esc(h.lead)}</p>
      <div class="hero-actions">
        <a href="/#contact" class="btn btn-sky btn-arrow">Start your campaign${ARROW}</a>
        <a href="#services" class="btn btn-outline">See the services</a>
      </div>
    </div>
  </section>

  <section id="services" class="container section" aria-labelledby="services-title">
    <div class="section-head">
      <p class="section-kicker">${esc(h.kicker)}</p>
      <h2 id="services-title">${esc(h.kicker)} services</h2>
    </div>
    <div class="service-links">
${cards}
    </div>
  </section>

  <section class="container section services" aria-labelledby="audience-title">
    <div class="section-head">
      <h2 id="audience-title">${esc(h.audienceTitle)}</h2>
    </div>
    <div class="cards cards-2">
${audience}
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
${qualificationSection('lead')}${pricingSection()}
  <section class="container section split section-flush-bottom" aria-labelledby="faq-title">
    <div class="split-head">
      <p class="section-kicker">FAQ</p>
      <h2 id="faq-title">${esc(h.kicker)} questions</h2>
    </div>
    <div class="split-body">
${faqHtml}
    </div>
  </section>

  <section class="cta-band">
    <div class="container cta-inner">
      <div>
        <h2>Ready for more real estate leads?</h2>
        <p>Tell us your markets and what makes a good lead, and we will get back to you.</p>
      </div>
      <a href="/#contact" class="btn btn-dark">Talk to us</a>
    </div>
  </section>`;

  const jsonLd = [
    {
      '@context': 'https://schema.org',
      '@type': 'Service',
      '@id': `${SITE}${path}#service`,
      name: cat.hub.name.replace(/^./, (c) => c.toUpperCase()),
      serviceType: cat.hub.name,
      description: h.description,
      url: SITE + path,
      provider: { '@id': ORG['@id'], '@type': 'Organization', name: ORG.name, url: ORG.url },
      areaServed: { '@type': 'Country', name: 'United States' },
      hasOfferCatalog: {
        '@type': 'OfferCatalog',
        name: `${cat.name} services`,
        itemListElement: list.map((s) => ({
          '@type': 'Offer',
          itemOffered: { '@type': 'Service', name: s.name, description: s.description, url: `${SITE}/services/${s.slug}` },
        })),
      },
    },
    {
      '@context': 'https://schema.org',
      '@type': 'FAQPage',
      mainEntity: h.faq.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })),
    },
    {
      '@context': 'https://schema.org',
      '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'Home', item: `${SITE}/` },
        { '@type': 'ListItem', position: 2, name: cat.hub.name, item: SITE + path },
      ],
    },
  ];

  return page({ title: h.title, description: h.description, path, body, jsonLd });
}
