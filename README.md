# oussportfol.cv — Oussama Ben Allal

Personal engineering portfolio, interactive technical workbench, and ATS-ready academic/recruiter CV for **Oussama Ben Allal** (3rd-year Licence in Computer Science, University of Médéa), built for international universities, admissions reviewers, and engineering teams.

- **Canonical URL:** `https://oussportfol.cv/`
- **Direct ATS PDF CV:** `https://oussportfol.cv/Oussama-Ben-Allal-CV.pdf`
- **Recruiter CV View (live web + print):** `https://oussportfol.cv/?mode=cv`
- **GitHub:** [`Ouss-exe`](https://github.com/Ouss-exe) (`Ouss-exe/oussportfol-cv` · flagship repo `Ouss-exe/osconcurrency`)

---

## Architecture

- **Framework:** React 19 + TypeScript 5.7 + Vite 6 (zero CSS frameworks, zero runtime analytics/trackers, zero unnecessary npm dependencies).
- **Single Source of Truth:** All biographical, academic, project, language, and document metadata lives in [`src/data/portfolio.ts`](src/data/portfolio.ts), typed by [`src/types/portfolio.ts`](src/types/portfolio.ts). Both the interactive portfolio and the Recruiter CV / exported PDF read from the exact same data model.
- **Visual System:** *Drafting Paper / Swiss Engineering Workbench* light & dark themes driven by semantic CSS tokens in [`src/styles/tokens.css`](src/styles/tokens.css). Theme initialization runs via an external synchronous script ([`public/theme-init.js`](public/theme-init.js)) to prevent flash-of-unstyled-content (FOUC) without needing `'unsafe-inline'` in CSP.
- **Interactive Workbench (`src/components/workbench/`):**
  - `AutonomousCanvas.tsx` — interactive 2D geometry trajectory & orbit simulation inspired by the future PFE concept.
  - `ConcurrencySim.tsx` — interactive operating-systems concurrency & synchronization playground.
  - `SecurityLab.tsx` — first-principles entropy, cipher, and security inspector.
  - `LexerLab.tsx` — browser re-implementation of the Python `MOT_CLE` / `NOMBRE` / `FIN` coursework lexical analyzer.
- **Recruiter & Admissions CV (`src/components/cv/`):**
  - Dedicated `?mode=cv` view with print-optimized A4 layout (`@media print`) and one-click PDF download (`/Oussama-Ben-Allal-CV.pdf`).
- **Zero-Dependency Asset Generators (`scripts/`):**
  - [`scripts/generate-og-image.mjs`](scripts/generate-og-image.mjs) — renders the 1200×630 Open Graph preview card (`public/og-image.png`) via locally installed Chrome or Microsoft Edge headless.
  - [`scripts/export-cv-pdf.mjs`](scripts/export-cv-pdf.mjs) — previews the production build locally and exports `public/Oussama-Ben-Allal-CV.pdf` via headless Chrome/Edge with selectable text and print stylesheet rules.

### Project Structure

```text
oussportfol-cv/
├── index.html                        # Canonical meta, Open Graph, Twitter Card, Person JSON-LD
├── vercel.json                       # Vercel SPA fallback, immutable asset caching & security headers
├── public/
│   ├── _headers                      # Cloudflare Pages / Netlify security & caching headers
│   ├── .well-known/security.txt      # RFC 9116 vulnerability disclosure metadata
│   ├── favicon.svg                   # Geometric OBA monogram favicon
│   ├── og-image.png                  # Generated 1200x630 Open Graph social card
│   ├── Oussama-Ben-Allal-CV.pdf      # Generated ATS-ready PDF CV
│   ├── robots.txt                    # Search crawler rules + sitemap reference
│   ├── site.webmanifest              # Web app / browser manifest
│   ├── sitemap.xml                   # Canonical sitemap (index + PDF CV)
│   └── theme-init.js                 # External CSP-safe FOUC theme initializer
├── scripts/
│   ├── export-cv-pdf.mjs             # Headless Chrome/Edge ATS PDF generator
│   └── generate-og-image.mjs         # Headless Chrome/Edge 1200x630 OG PNG generator
└── src/
    ├── App.tsx                       # Portfolio <-> Recruiter CV mode orchestration
    ├── data/portfolio.ts             # Single source of truth for all profile & CV content
    ├── types/portfolio.ts            # TypeScript contracts
    ├── styles/                       # tokens.css & global.css
    └── components/
        ├── cv/                       # RecruiterCVView + print stylesheet
        ├── sections/                 # Hero, Projects, Background, Contact
        └── workbench/                # Interactive technical labs
```

---

## Local Development & Scripts

**Prerequisites:** Node.js 20+ (tested on Node 24) and Google Chrome or Microsoft Edge locally if regenerating the OG image or CV PDF.

```bash
# Install dependencies
npm install

# Start Vite dev server (HMR)
npm run dev

# Type-check app + Vite config
npm run typecheck

# Production type-check & bundle -> dist/
npm run build

# Preview production bundle locally
npm run preview

# Regenerate 1200x630 Open Graph card -> public/og-image.png
npm run og

# Regenerate ATS-ready PDF CV -> public/Oussama-Ben-Allal-CV.pdf
# (run `npm run build` first so the latest dist/ is exported)
npm run pdf
```

> **Windows PowerShell note:** If PowerShell execution policy blocks `npm.ps1`, invoke `npm.cmd run <script>` or run `node scripts/...` directly. Both scripts accept an optional `CHROME_PATH` environment variable if Chrome/Edge is installed in a non-standard location.

---

## Updating Content (`src/data/portfolio.ts`)

All visible portfolio copy, CV entries, contact details, coursework, achievements, and project documentation are driven by [`src/data/portfolio.ts`](src/data/portfolio.ts).

1. Edit [`src/data/portfolio.ts`](src/data/portfolio.ts) (TypeScript enforces every required field via `src/types/portfolio.ts`).
2. Run `npm run build` to verify type safety and compile `dist/`.
3. Run `npm run pdf` to regenerate `public/Oussama-Ben-Allal-CV.pdf` from the updated build so the downloadable PDF stays 100% in sync with the live site.
4. Commit the updated `src/data/portfolio.ts` and `public/Oussama-Ben-Allal-CV.pdf`.

---

## Security Headers & Privacy Posture

This site ships zero third-party analytics, zero cookies, and zero inline executable JavaScript. Production headers are configured identically in [`vercel.json`](vercel.json) (Vercel) and [`public/_headers`](public/_headers) (Cloudflare Pages / Netlify):

| Header | Policy |
| --- | --- |
| `Content-Security-Policy` | `default-src 'self'; script-src 'self'; style-src 'self' https://fonts.googleapis.com; style-src-attr 'unsafe-inline'; font-src 'self' https://fonts.gstatic.com; img-src 'self' data:; connect-src 'self'; manifest-src 'self'; object-src 'none'; base-uri 'none'; form-action 'self'; frame-ancestors 'none'; upgrade-insecure-requests` |
| `Strict-Transport-Security` | `max-age=63072000; includeSubDomains; preload` |
| `X-Frame-Options` | `DENY` |
| `X-Content-Type-Options` | `nosniff` |
| `Referrer-Policy` | `strict-origin-when-cross-origin` |
| `Permissions-Policy` | `camera=(), microphone=(), geolocation=(), payment=(), usb=()` |
| `Cross-Origin-Opener-Policy` | `same-origin` |

- **Zero `'unsafe-inline'` in `script-src`:** Theme initialization lives in `/theme-init.js`, and the `Person` schema uses non-executable `application/ld+json`.
- **Immutable bundle caching:** `/assets/*` (Vite content-hashed JS/CSS) is served with `Cache-Control: public, max-age=31536000, immutable`.
- **RFC 9116 disclosure file:** Published at `/.well-known/security.txt` (`Contact: mailto:oussamabenallal33@gmail.com`, `Expires: 2027-12-11T00:00:00.000Z` — refresh annually).

---

## Deployment

`npm run build` outputs a standalone static bundle to `dist/` ready for any static host. SPA rewrites, immutable asset caching, and HTTP security headers are configured in [`vercel.json`](vercel.json) (Vercel) and [`public/_headers`](public/_headers) (Cloudflare Pages / Netlify).
