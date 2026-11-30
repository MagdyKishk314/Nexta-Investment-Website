# Nexta Investment website

Marketing site for Nexta Investment (cold calling and lead generation), served by a small Node/Express server.

## Run

Requires Node 22.9 or newer.

```sh
npm install
npm run dev     # restarts on file changes
npm start       # production
```

Open http://localhost:3000.

## Configuration

Copy `.env.example` to `.env`. Everything is optional:

- `PORT`: defaults to 3000.
- `NODE_ENV=production`: turns on asset caching and the HTTPS upgrade header.
- `TRUST_PROXY`: set this (for example to `1`) behind a reverse proxy so rate limiting sees real client IPs.
- `SMTP_*`, `CONTACT_TO`, `CONTACT_FROM`: email each contact form message to `CONTACT_TO`.
- `ADMIN_USERNAME`, `ADMIN_PASSWORD` (12+ characters): the login for `/admin`.
- `MONGODB_URI` (plus `MONGODB_USER`, `MONGODB_PASS`, optional `MONGODB_DB`, default `nexta`): the database for the blog, its images, analytics and leads. Without it the site runs normally, but the blog and analytics are off and leads are only in `data/`.
- `SITE_URL`: the public address, used in canonical links, the sitemap and the RSS feed (default `https://nextainvestment.com`).
- `REDIRECT_HOSTS`: extra domains that should send visitors to `SITE_URL` with a permanent redirect, comma-separated (e.g. a misspelled `nextainvestments.com`). `www.` is always redirected.
- `SAME_AS`: the company's official profiles (LinkedIn, Clutch, Google Business Profile...), comma-separated `https://` links, added to the Organization structured data.

### SEO and AI readability

- Every page has a canonical link, social card tags (image: `public/assets/og-image.png`) and structured data: Organization and WebSite on the homepage (with the alternate names *Nexta Investments* and *Nexta*), Service, FAQPage and BreadcrumbList on service pages.
- `/real-estate-lead-generation` is the overview page for the Real Estate category (`lib/hub-page.js`), targeting "real estate lead generation".
- `/llms.txt` and `/llms-full.txt` give AI assistants a plain-text summary of the whole site, built from `lib/services.js` and the homepage FAQ.
- `/robots.txt` welcomes search and AI crawlers by name and keeps them out of `/admin` and `/api/`.
- `CLARITY_ID`, `META_PIXEL_ID`: optional Microsoft Clarity and Meta Pixel. They are off until set, and wait for cookie consent where it is required.

## Admin panel, analytics and blog

These were ported from the Dialkeepers site.

- **`/admin`**: log in with `ADMIN_USERNAME` and `ADMIN_PASSWORD`. The session is a signed, HTTP-only cookie that lasts 7 days. After 10 wrong passwords from one IP, that IP has to wait 15 minutes.
  - **Analytics:** visitors, page views, visit length, bounce rate, leads, and email and phone clicks, each compared with the period before. Also: a trend chart, the contact funnel, sources and campaigns, pages, entry and exit pages, page-to-page flows, clicks, countries, devices and recent visits. Every list can filter the whole report. Filters: source, campaign, UTM source, country, device, browser, system, landing page, viewed page, visit length, new or returning visitor, and outcome.
  - **Leads:** every contact form message, with the visitor's source, campaign, landing page and path through the site. Leads can be downloaded as CSV.
  - **Blog:** write posts in Markdown with a live preview. You can upload a cover image and inline images (they are shrunk in the browser and stored in MongoDB). Posts can be saved as drafts or published.
- **Tracker (`public/js/track.js`):** records page views, clicks, scroll depth, time on page, the contact-form start and send (`/api/collect`), and email and phone link clicks.
  - Visitors in the EU, EEA, UK and Switzerland, and visitors whose country is unknown, see a cookie banner first. The country comes from the `x-vercel-ip-country`, `cf-ipcountry` or `x-country-code` header.
  - IP addresses are never stored in analytics. Events are deleted after about 13 months.
  - Bots and the logged-in admin are not counted.
- **Blog pages:**
  - `/blog` (12 posts per page) and `/blog/<slug>`, with BlogPosting, FAQPage and BreadcrumbList structured data.
  - A post's "## FAQ" section, with `###` questions, becomes FAQ structured data.
  - Also: `/blog/feed.xml` (RSS), `/sitemap.xml` (all pages, services and posts) and `/robots.txt`.
  - The homepage shows the newest 3 posts once any are published.
- **`/privacy`:** the privacy policy, which describes what the code above collects. Have it reviewed before launch.

## Structure

- `server.js`: Express server with security headers, page routes (`/`, `/team`, `/privacy`, `/services/:slug`, `/blog`, `/admin`), static files, the `/api/contact`, `/api/collect`, `/api/posts` and `/api/admin` endpoints, `/healthz` and a 404 page.
- `lib/analytics.js`, `lib/admin.js`, `lib/auth.js`, `lib/blog.js`, `lib/posts.js`, `lib/images.js`, `lib/leads.js`, `lib/db.js`, `lib/page.js`: analytics, the admin API, the login, the blog, and the MongoDB connection.
- `lib/services.js`: the service catalogue (categories and services, with each service page's text). Add or edit a service here: the Services menu, the footer and the page at `/services/<slug>` all update from it.
- `lib/layout.js`: the shared header (including the Services menu) and footer.
- `lib/service-page.js`: the template for service pages.
- `views/`: the homepage, team, privacy, admin and 404 pages. `<!-- @header -->` and `<!-- @footer -->` are filled in from `lib/layout.js`.
- `public/`: CSS, JS, images and the hero video.
- `data/contact-submissions.jsonl`: every contact form message, one JSON object per line. It is created on the first message and ignored by git.

## Contact form

`POST /api/contact` takes `name`, `email` and `message` (required) plus `company` and `industry`. It validates the input, allows 5 messages per IP every 15 minutes, and has a hidden spam-trap field. Messages are always saved to `data/`, also saved in MongoDB when it is configured (shown in `/admin` > Leads), and emailed when SMTP is configured.
