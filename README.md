# Munjal Nayak — portfolio website

**Live site:** [munjal.dev](https://munjal.dev)

An engineering portfolio in an orange-and-black "instrument panel" style, with full
write-up pages for the main builds and its own privacy-friendly analytics.

## Tech stack

- **React 18**, **TypeScript** and **Vite** (a multi-page build: the home page, one page per
  project write-up, and the privacy page)
- **Tailwind CSS**, with the colours kept as CSS variables so dark and light mode share one set
  of class names
- **Framer Motion** for animation, **lucide-react** for icons
- Self-hosted fonts from Fontsource: Chakra Petch, Instrument Sans, Martian Mono, Doto
- **Own analytics** in `analytics/`: a small Node.js server with SQLite and a dashboard. No
  Google Analytics and no other third-party scripts.

## Project structure

```
index.html, privacy.html       page entry points
projects/*.html                entry points of the project write-ups
src/
├── main.tsx, App.tsx          the home page
├── data/index.ts              ⭐ ALL THE CONTENT: profile, experience, skills, projects, ...
├── components/                home page sections, project modal, lightbox, command palette
├── pages/                     the project write-ups and the privacy page
├── case/                      the shared layout of those pages
├── lib/analytics.ts           the visit tracker (sends to /api/e on the same site)
└── index.css                  colour tokens (--c-*) for dark mode and .light mode
assets/                        static files, served from the site root (img/, pdf/, video/, ...)
analytics/                     analytics server, dashboard (/admin) and its tests
deploy/                        DigitalOcean: Caddyfile, systemd units, setup and update scripts
docs/                          design research and the DigitalOcean guide
scripts/optimize-images.mjs    makes the fast-loading image versions
```

## Editing content

Everything shown on the home page lives in **`src/data/index.ts`**. The comment above
`projects` there has a template for adding a project; only `slug`, `title`, `tagline`,
`kind`, `status` and `summary` are required.

Files in `assets/` are served from the site root: `assets/img/photo.jpg` is `/img/photo.jpg`
and `assets/pdf/CV_Munjal_Nayak.pdf` is `/pdf/CV_Munjal_Nayak.pdf`.

After adding or replacing photos in `assets/img/`, run `npm run optimize:images` and commit
the new files in `assets/img/opt/` and `src/data/image-manifest.json`. The site still works if
you forget; it just loads the full-size images.

## Colours and fonts

The colours are CSS variables in `src/index.css` (`--c-bg`, `--c-accent`, ...), written as
RGB numbers. `:root` holds the dark theme and `.light` the light one. Tailwind maps them to
class names in `tailwind.config.js`. `docs/design-research.md` explains the choices.

## Development

```bash
npm install
npm run dev        # http://localhost:5173
npm run build      # type-check and build into dist/
npm run preview    # serve dist/
```

### Analytics, locally

The analytics server needs Node.js 22.13 or newer and has no dependencies.

```bash
cd analytics
npm run hash-password        # prints an ADMIN_PASSWORD_HASH=... line
# put that line and COOKIE_SECURE=0 in analytics/.env
npm start                    # http://127.0.0.1:8787/admin
npm test
```

The Vite dev server passes `/api` and `/admin` through to it. The tracker only runs on
munjal.dev; start Vite with `VITE_ANALYTICS_DEV=1 npm run dev` to send visits from localhost.
Location lookups need the DB-IP Lite files: `node scripts/update-geo.mjs` (inside
`analytics/`) downloads them.

## Hosting

The site is moving to a DigitalOcean droplet, together with the analytics:
**[docs/deploy-digitalocean.md](docs/deploy-digitalocean.md)** goes through it step by step.
`vercel.json` keeps the Vercel set-up (used for test.munjal.dev) working the same way.

## Contact

- **Email:** munjal@outlook.in
- **LinkedIn:** [linkedin.com/in/munjalnyk](https://linkedin.com/in/munjalnyk)
- **GitHub:** [github.com/Munjalnyk](https://github.com/Munjalnyk)
