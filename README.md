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

## Structure

- `server.js`: Express server with security headers, page routes (`/`, `/team`, `/services/:slug`), static files, the `/api/contact` endpoint, `/healthz` and a 404 page.
- `lib/services.js`: the service catalogue (categories and services, with each service page's text). Add or edit a service here: the Services menu, the footer and the page at `/services/<slug>` all update from it.
- `lib/layout.js`: the shared header (including the Services menu) and footer.
- `lib/service-page.js`: the template for service pages.
- `views/`: the homepage, team page and 404 page. `<!-- @header -->` and `<!-- @footer -->` are filled in from `lib/layout.js`.
- `public/`: CSS, JS, images and the hero video.
- `data/contact-submissions.jsonl`: every contact form message, one JSON object per line. It is created on the first message and ignored by git.

## Contact form

`POST /api/contact` takes `name`, `email` and `message` (required) plus `company` and `industry`. It validates the input, allows 5 messages per IP every 15 minutes, and has a hidden spam-trap field. Messages are always saved to `data/` and also emailed when SMTP is configured.
