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

- `server.js`: Express server with security headers, static files, the `/api/contact` endpoint, `/healthz` and a 404 page.
- `public/`: the site itself (HTML, CSS, JS and the logo).
- `data/contact-submissions.jsonl`: every contact form message, one JSON object per line. It is created on the first message and ignored by git.

## Contact form

`POST /api/contact` takes `name`, `email` and `message` (required) plus `company` and `industry`. It validates the input, allows 5 messages per IP every 15 minutes, and has a hidden spam-trap field. Messages are always saved to `data/` and also emailed when SMTP is configured.
