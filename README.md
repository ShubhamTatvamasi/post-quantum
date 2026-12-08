# Post-Quantum Atlas

[![Deploy to GitHub Pages](https://github.com/ShubhamTatvamasi/post-quantum/actions/workflows/deploy.yml/badge.svg)](https://github.com/ShubhamTatvamasi/post-quantum/actions/workflows/deploy.yml)

A visual field guide to post-quantum cryptography: the NIST standards, the protocols
that carry them, and every place in the stack that has to change.

**Live:** <https://shubhamtatvamasi.com/post-quantum/>  
**Repository:** <https://github.com/ShubhamTatvamasi/post-quantum>

Built with **Astro 7 + Svelte 5**. Static output, no server runtime, no analytics, no external
fonts. Deployed by **GitHub Actions** to **GitHub Pages**.

---

## What is in here

| Route | What it does |
| --- | --- |
| `/` | The argument: two clocks, the map, the shelf, the deadline wall |
| `/atlas/` | 32 domains across 9 layers, filterable, with a detail drawer |
| `/atlas/<domain>/` | Full page per domain: what breaks, steps, verification command, caveats |
| `/algorithms/` | Interactive size explorer and the NIST shelf |
| `/algorithms/<id>/` | Parameters, sizes, trade-offs, code snippets, where it lands |
| `/lab/` | Step-through ML-KEM handshake, ML-DSA signature and hybrid combiner |
| `/planner/` | Mosca's inequality, prioritised domains and a saved checklist |
| `/timeline/` | Standards, deployments and policy deadlines, 1994 → 2035, with primary citations |
| `/threat/` | Shor, Grover, harvest-now-decrypt-later, and the honest uncertainty |
| `/sizes/` | Packet-budget calculator and the full size table |
| `/glossary/` | 48 terms with search and group filters |
| `/paths/` | Five curated reading routes |
| `/review/` | Flashcards |
| `/cheatsheet/` | Printable one-pager with sizes, dates, commands and vendor questions |

Everything is static HTML. The interactive parts are small Svelte islands loaded only
where they are used. The theme is **system-first**: it follows the OS by default and
remembers a manual Light or Dark choice.

---

## Run it locally

```bash
npm install
npm run dev          # http://localhost:4321/post-quantum/
```

The local base path defaults to `/post-quantum`. Override it when needed:

```bash
BASE_PATH=/ npm run dev
```

Production build:

```bash
npm run build        # runs astro check, then builds to dist/
npm run preview
```

Node 22.23.4+ is required (Node 24 is used in CI and recommended locally).

---

## Deployment

The workflow is `.github/workflows/deploy.yml`. It verifies pull requests and every push to
`main`. Main pushes and manual runs on `main` also upload `dist/` as a Pages artifact and deploy it to
**<https://shubhamtatvamasi.com/post-quantum/>**. Deployment credentials are scoped only to
the deploy job.

### How this deployment is configured

- Repository: `ShubhamTatvamasi/post-quantum`
- Pages source: **GitHub Actions** (`build_type: workflow`)
- Custom domain: `shubhamtatvamasi.com` (on the user site)
- Project path: `/post-quantum/`
- Certificate: managed by GitHub Pages, HTTPS enforced

No `CNAME` file is needed in this repository. GitHub Pages serves the project under
`/post-quantum/` on the user site's custom domain. Only `main` can deploy, including manual
runs, and production deployments share a single concurrency lock.

Crawlers read `robots.txt` at the **origin root**, not at `/post-quantum/robots.txt`. The
project emits its local file for completeness, but the user site's root `robots.txt` must
include `Sitemap: https://shubhamtatvamasi.com/post-quantum/sitemap-index.xml`, or the sitemap
must be submitted directly through search-engine webmaster tools.

### First-time setup (fork or rename)

1. Push the repository to GitHub.
2. **Settings → Pages → Build and deployment → Source: GitHub Actions.**
3. Set `SITE_URL` to the deployment origin (for example `https://owner.github.io`) in the
   workflow environment or repository variables. Without it, canonical URLs and the sitemap
   will continue pointing at the upstream site, which is incorrect for a fork.
4. Push to `main` (or run the workflow manually on `main`).

The base path is derived from the repository name in CI:

```js
GITHUB_REPOSITORY = "ShubhamTatvamasi/post-quantum"  →  base = "/post-quantum"
```

So renaming the repository updates the URL prefix automatically. The special case
`owner.github.io` is served at the domain root and is handled automatically. Set `SITE_URL`
separately: repository-name inference cannot determine a fork's canonical origin.

### Custom domain / subpath

This project is served at `https://shubhamtatvamasi.com/post-quantum/`, so the
repository stays named `post-quantum` and the custom domain lives on the user site
(`shubhamtatvamasi.com`). GitHub Pages serves the project at `/<repo>/` under that
domain.

If you instead serve it at the root of a domain, set an explicit base:

```bash
BASE_PATH=/ SITE_URL=https://example.com npm test
```

`BASE_PATH` and `SITE_URL` are read again by the verifier and preview server. Export them for
the whole shell session, or repeat them for `npm run preview`; do not build with one base and
verify or preview with another.

Or commit it in `astro.config.mjs`:

```js
const base = process.env.BASE_PATH ?? "/";
```

### Environment variables

| Variable | Default | Purpose |
| --- | --- | --- |
| `BASE_PATH` | repo name, or `/post-quantum` locally | URL prefix |
| `SITE_URL` | `https://shubhamtatvamasi.com` | Canonical URLs and sitemap |
| `GITHUB_REPOSITORY` | — | Set by Actions; used to infer the base path |

### Renaming the project

If you want a different name than **Post-Quantum Atlas**:

1. `src/lib/site.ts` — `name`, `short`, `tagline`, `description`, `edition`.
2. `src/components/Nav.astro` and `src/components/Footer.astro` — the brand text and mark.
3. `public/favicon.svg`, `public/og.svg`, `public/og.png` — the mark and social card.
4. `package.json` — the `name` field.
5. `README.md` — the title.

The URL prefix follows the repository name automatically. For local development with a
different prefix:

```bash
BASE_PATH=/your-repo npm run dev
```

---

## Editing content

Reusable facts live in typed data files, not in page markup. Change one file and the generated
pages, search results and flashcards update. Landing-page prose, the printable cheat sheet and
social artwork intentionally contain some editorial summaries that must be reviewed separately.

| File | Holds |
| --- | --- |
| `src/data/domains.ts` | 32 domains: status, urgency, threat, steps, verify command, standards |
| `src/data/algorithms.ts` | Algorithms, parameter sets, byte sizes, trade-offs, sources |
| `src/data/timeline.ts` | Dated standards, deployments and policy events |
| `src/data/glossary.ts` | Terms and definitions |
| `src/data/learn.ts` | Learning paths and review cards |
| `src/lib/types.ts` | Layer and status taxonomy, domain interface |
| `src/lib/site.ts` | Name, tagline, edition, navigation |

### Updating a status

Statuses are about **deployability**, not mathematics:

- `deployed` — on by default in mainstream stacks
- `available` — standards and shipping implementations exist, opt-in
- `drafting` — standards work is open; expect wire-format changes
- `gap` — no interoperable NIST-standard path yet
- `watch` — research, non-NIST, or structurally hard

When you change one, also update `statusNote` and the edition string in `src/lib/site.ts`.
The counts on the home page and atlas are computed automatically.

### Adding a domain

1. Add an object to `src/data/domains.ts` matching the `Domain` interface.
2. Pick an existing `layer` and `glyph` from `src/lib/icons.ts`.
3. Add related slugs that already exist.
4. The page, atlas card, search entry and planner references are generated automatically.
5. Review editorial count references and `public/og.svg` / `public/og.png`, which are static artwork.

### Adding an algorithm

1. Add an object to `src/data/algorithms.ts`.
2. Add code snippets for it in the `snippets` map in
   `src/pages/algorithms/[id].astro` (optional).
3. The detail page, shelf card, command palette entry and size chart update automatically.

### Updating the review deck

Add a `{ tag, q, a }` object to `reviewCards` in `src/data/learn.ts`. Keep each answer to
2–4 sentences; the card is a prompt, not a chapter.

---

## Project structure

```
.github/workflows/deploy.yml   CI → GitHub Pages
astro.config.mjs               base path inference, sitemap, alias
public/                        favicon, OG image, .nojekyll
scripts/verify-build.mjs       links, island assets, metadata and sitemap checks
tests/                        unit tests for content integrity and search
src/
  components/                  Astro chrome + Svelte islands
    EcosystemAtlas.svelte      filterable map + detail drawer
    AlgorithmExplorer.svelte   size chart + algorithm cards
    CryptoLab.svelte           step-through protocol walkthrough
    Planner.svelte             Mosca inequality + checklist
    TimelineExplorer.svelte    axis + filtered event list
    PacketBudget.svelte        transport-specific payload budgets
    Search.svelte              lazy-loaded ⌘K command palette
    GlossaryFilter.svelte      term search
    Review.svelte              flashcards
    HeroVisual.svelte          the two-futures hero
  data/                        all editable content
  layouts/Base.astro           head, nav, footer, theme, scroll progress
  lib/                         site config, taxonomy, search index, icons
  pages/                       routes, including generated robots.txt
  styles/global.css            design tokens, layout, print
```

---

## Design notes

- **System-first theme**: follows `prefers-color-scheme` by default, with persisted
  **Light** and **Dark** overrides. The top-bar theme switch shows three visible buttons
  (System, Light, Dark); System updates live when the OS preference changes, and the
  effective theme is applied before first paint to avoid a flash.
- **Colour is semantic**: cyan = key establishment, amber = signatures, green =
  deployed/symmetric, violet = quantum threat, red = risk. The same colours are used in
  every diagram.
- **Type**: system sans for prose, a serif for display, system mono for data. No web font
  requests.
- **Motion** is limited to handshakes, packets and reveals, and is disabled under
  `prefers-reduced-motion`.
- **Accessibility**: skip link, focus-visible rings, inert backgrounds, focus-contained dialogs
  with focus restoration, and keyboard navigation in the search palette, review cards and lab.
  Search and theme controls are hidden when JavaScript is unavailable.
- **Search on demand**: the small palette hydrates at idle; the full search corpus loads only
  when search is first opened.
- **No cookies, no tracking, no third-party scripts.**

---

## Verification before publishing

```bash
npm test               # unit tests, type-check, build, and generated-site verification
npm run test:unit      # content integrity and search behavior only
```

For a faster iteration loop, run `npm run build` followed by `npm run verify`. Unit tests cover
content relationships, algorithm tables, citations and every search destination. The build
verifier checks local links and fragments, Astro island entry points, duplicate IDs, required
deployment files, canonical/social metadata, and the exact public route set in the sitemap.

Then spot-check the things that break most often:

- [ ] `dist/404.html` exists (GitHub Pages needs it at the root)
- [ ] `dist/sitemap-index.xml` and `dist/robots.txt` use the right domain and base path;
  the origin's root `robots.txt` or webmaster-tool submission points to the sitemap
- [ ] `/post-quantum/` loads with assets under `/post-quantum/_astro/`
- [ ] `openssl` / `ssh` commands in the atlas are still accurate
- [ ] the edition string and "verified" date are current

---

## Sources

The guide is built from primary sources: NIST FIPS 203/204/205, SP 800-208 and draft SP
800-230, NIST IR 8547 and IR 8610, the HQC v5.1 specification, NSA CNSA 2.0, UK NCSC
guidance, the EU NIS Cooperation Group roadmap, IETF RFCs and drafts (including RFC 9370,
9882, 9936, 9958, 9980, 10024, 10042 and 10082), GSMA PQTN material, and vendor documentation for
OpenSSH, OpenSSL, cloud KMS, HSMs and network equipment. Deployment claims and source
links were checked in December 2026.

This is an independent guide. It is not affiliated with NIST, NSA or any vendor, and it is
not legal or compliance advice.
