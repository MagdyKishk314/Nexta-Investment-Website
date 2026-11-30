// Shared header and footer, generated from the service catalogue.
import { categories, servicesInCategory } from './services.js';

export const esc = (s) =>
  String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

const ICONS = {
  home: '<path d="M3 10.5 12 3l9 7.5"/><path d="M5 9.5V21h14V9.5"/><path d="M10 21v-6h4v6"/>',
  tool: '<path d="M14.7 6.3a4 4 0 0 0-5.4 5.4L3 18l3 3 6.3-6.3a4 4 0 0 0 5.4-5.4l-2.6 2.6-2.4-.6-.6-2.4z"/>',
  briefcase: '<rect x="3" y="7" width="18" height="13" rx="2"/><path d="M9 7V5a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2v2"/><path d="M3 13h18"/>',
  user: '<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>',
  clipboard: '<rect x="5" y="4" width="14" height="17" rx="2"/><path d="M9 4V3h6v1"/><path d="M9 11h6M9 15h4"/>',
};
const icon = (name) =>
  `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[name]}</svg>`;
const CHEVRON_RIGHT = '<svg class="mega-cat-arrow" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m9 6 6 6-6 6"/></svg>';
const CHEVRON_DOWN = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg>';

export function header(currentPath = '/') {
  const cur = (path) => (path === currentPath ? ' aria-current="page"' : '');
  const currentService = currentPath.startsWith('/services/') || categories.some((c) => c.hub?.path === currentPath) ? currentPath : null;
  const activeCat =
    (currentService &&
      categories.find((c) => c.hub?.path === currentService || servicesInCategory(c.id).some((s) => `/services/${s.slug}` === currentService))) ||
    categories[0];

  const groups = categories
    .map((c) => {
      const active = c.id === activeCat.id;
      const links = servicesInCategory(c.id)
        .map((s) => `              <li><a href="/services/${s.slug}"${cur(`/services/${s.slug}`)}>${esc(s.name)}</a></li>`)
        .join('\n');
      return `          <div class="mega-group${active ? ' is-active' : ''}">
            <button class="mega-cat" type="button" aria-expanded="${active}" aria-controls="mega-${c.id}">
              <span class="mega-icon">${icon(c.icon)}</span>
              <span class="mega-cat-text"><span class="mega-cat-name">${esc(c.name)}</span><span class="mega-cat-desc">${esc(c.blurb)}</span></span>
              ${CHEVRON_RIGHT}
            </button>
            <ul id="mega-${c.id}" class="mega-panel" aria-label="${esc(c.name)} services">
${links}
            </ul>
          </div>`;
    })
    .join('\n');

  return `<header class="site-header">
  <div class="container header-inner">
    <a href="/" class="brand" aria-label="Nexta Investment home">
      <img src="/assets/logo-mark.svg" alt="" width="52" height="52">
      <span class="brand-text"><span class="brand-name">Nexta</span><span class="brand-sub">INVESTMENT</span></span>
    </a>
    <button class="nav-toggle" type="button" aria-expanded="false" aria-controls="site-nav" aria-label="Open menu">
      <svg class="icon-open" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M4 7h16M4 12h16M4 17h16"/></svg>
      <svg class="icon-close" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>
    </button>
    <nav id="site-nav" class="site-nav" aria-label="Main">
      <ul>
        <li><a href="/"${cur('/')}>Home</a></li>
        <li class="has-mega">
          <button class="mega-toggle${currentService ? ' is-current' : ''}" type="button" aria-expanded="false" aria-controls="mega-menu">Services${CHEVRON_DOWN}</button>
          <div id="mega-menu" class="mega">
${groups}
          </div>
        </li>
        <li><a href="/team"${cur('/team')}>Team</a></li>
        <li><a href="/blog"${cur('/blog')}>Blog</a></li>
        <li><a href="/#contact" class="btn btn-dark">Talk to us</a></li>
      </ul>
    </nav>
  </div>
</header>`;
}

export function footer() {
  const serviceCols = categories
    .map(
      (c) => `        <li class="footer-svc-group">${c.hub ? `<a class="footer-svc-cat" href="${c.hub.path}">${esc(c.hub.name)}</a>` : `<span class="footer-svc-cat">${esc(c.name)}</span>`}
          <ul>
${servicesInCategory(c.id).map((s) => `            <li><a href="/services/${s.slug}">${esc(s.name)}</a></li>`).join('\n')}
          </ul>
        </li>`
    )
    .join('\n');

  return `<footer class="site-footer">
  <div class="container footer-grid">
    <div class="footer-brand">
      <div class="footer-name">Nexta</div>
      <p>Growth, one call at a time.</p>
      <p>Cold calling and lead generation services for the US market.</p>
      <p class="footer-contact"><a href="mailto:sales@nextainvestment.com">sales@nextainvestment.com</a><br><a href="tel:+201008162680">+20 100 816 2680</a></p>
    </div>
    <nav class="footer-col footer-services" aria-label="Services">
      <h2 class="footer-heading">Services</h2>
      <ul class="footer-svc-list">
${serviceCols}
      </ul>
    </nav>
    <nav class="footer-col" aria-label="Company">
      <h2 class="footer-heading">Company</h2>
      <ul>
        <li><a href="/team">Our team</a></li>
        <li><a href="/blog">Blog</a></li>
        <li><a href="/#agents">Our agents</a></li>
        <li><a href="/#qualification">Lead qualification</a></li>
        <li><a href="/#pricing">Pricing</a></li>
        <li><a href="/#faq">FAQ</a></li>
        <li><a href="/#contact">Contact us</a></li>
      </ul>
    </nav>
  </div>
  <div class="container footer-bottom">
    <span>© <span id="year">2026</span> Nexta Investment</span>
    <a href="/privacy">Privacy policy</a>
  </div>
</footer>`;
}
