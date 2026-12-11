# Jiangu 鑒古 — a daily game of Chinese art

Players see real objects from open-access museum collections and guess **where in China** each was made (a pin on a map) and **when** (a dynasty, period, reign or archaeological culture). Up to 10,000 points per object; ten objects a day, the same for everyone. Fully available in English, 简体中文 and 繁體中文.

* **Daily challenge** of 10 objects, rolling over at midnight China Standard Time
* Full-screen play view: a large map with the object panel floating over it, and a full-width timeline with dynasty bands, a BCE/CE year axis and a zoomed strip for sub-periods and reign periods
* Results view on the same full-screen map: every answer with your guesses, per-object details, optional "Today's players" statistics and guess map, a Wordle-style share grid and a downloadable PNG card
* Practice, Explore and Archive modes were removed for now to focus on the core game (they are in git history)

No accounts, no server, no paid services: the site is static files plus images loaded directly from the museums' own servers.

## Quick start

```bash
npm install
npm run dev            # http://localhost:5173
npm test               # scoring, date parsing, normalisation, daily selection, translation completeness
npm run build          # static site in dist/
```

The repository ships with a built dataset in `public/data/`, so the game runs without re-ingesting.

## Data pipeline

```bash
npm run ingest:cma     # Cleveland Museum of Art API            → data/raw/cma/records.json
npm run ingest:met     # Met Collection API (slow, resumable)   → data/raw/met/records.json
npm run fetch:fsg      # Smithsonian Open Access S3 dump (Freer|Sackler)
npm run ingest:fsg
npm run ingest:npm     # National Palace Museum open API (needs a network that reaches odapi.npm.gov.tw)
npm run ingest:aic     # Art Institute of Chicago API (split into date ranges: 1,000-hit search limit)
npm run build:dataset  # normalise + quality gate + dedupe → public/data/index.json, objects/NN.json, docs/DATA_REPORT.md
npm run build:dailies  # freeze daily challenges (past dates never change) → public/data/dailies.json
npm run build:basemap  # Natural Earth → public/data/basemap/*.json (needs the NE zips in data/raw/naturalearth/)
npm run build:places   # geoBoundaries → public/data/places.json, the accepted answer areas (needs chn_ADM1/ADM2 in data/raw/boundaries/)
```

Every HTTP response is cached under `data/raw/` (git-ignored), so normalisation rules can be changed and re-run offline.

See **[docs/DATA_SOURCES.md](docs/DATA_SOURCES.md)** for what each museum actually provides, licensing, and the playability rules; **[docs/DATA_REPORT.md](docs/DATA_REPORT.md)** for current counts; **[docs/SCORING.md](docs/SCORING.md)** for the formulas.

## Architecture

```
shared/            used by both the pipeline and the app
  periods.ts       Chinese periodisation: cultures, dynasties, sub-periods, parallel regimes, reigns (3 languages)
  gazetteer.ts     provinces, cities, kilns, culture areas, broad regions — points + uncertainty radii + precision levels
  artists.ts       painters with a documented single base of activity
  scoring.ts       place + time scoring
  daily.ts         deterministic, stratified daily selection
  types.ts         GameObject / IndexEntry data model
scripts/
  ingest/adapters/ one adapter per museum → common SourceRecord (verbatim museum fields)
  ingest/normalize.ts  all interpretation: dates → periods → place of manufacture → category → quality gate
  build-dataset.ts / build-dailies.ts / build-basemap.ts
src/               React + TypeScript (Vite)
  i18n/            centralised messages: en.ts defines keys; zh-Hans.ts, zh-Hant.ts must match (type-checked + tested)
  components/      ObjectViewer (pan/zoom), MapPicker (Leaflet + Natural Earth), Timeline, Game, Results, ObjectInfo
  pages/           Home, Play, ObjectPage (linked from results), About
  game/            data loading, progress storage (ProgressStore interface), share text/card
```

### Key decisions and trade-offs

* **Static site, no database.** The dataset is a ~1.2 MB index of playable objects (a second index of chronology-only objects loads only for Explore / time-only practice) plus 512 shards of ≤250 KB fetched on demand. Daily selection runs in the browser and is frozen at build time, so hosting is free (GitHub Pages, Cloudflare Pages, Netlify) and there is nothing to operate. A database (e.g. Supabase/Postgres) becomes worthwhile when accounts, cross-device stats and leaderboards are added; progress already goes through a `ProgressStore` interface (`src/game/storage.ts`) so a server-backed store can replace `localStorage` without touching the game.
* **Leaflet + Natural Earth GeoJSON instead of a tile service.** No API keys or per-request costs; ~170 KB of map data; province labels rendered in the current language. MapLibre was dropped because text labels need a glyph server.
* **Images are hotlinked, not copied.** Objects store the museum's own image URLs (and IIIF base where available) with licence and attribution.
* **Hash routing** keeps deep links working on any static host without rewrite rules.
* **Frozen dailies.** `build:dailies` never rewrites an existing date, so adding museums only affects future challenges. The client falls back to computing the selection if a date is missing.
* **Honest geography.** Only fields that state a place of *origin* are read for cities/provinces; kiln names are read from titles/media; imitations ("imitating Ge ware", 仿汝) are ignored; find-spots are stored separately and never used as the answer. Inferred attributions (imperial porcelain → Jingdezhen; painter → their base) are labelled as such on the reveal screen.

### Today's players (optional backend)

The results page can show every player's guesses and how you compare (like Anthropeum). This needs a small
shared database; the site uses [Supabase](https://supabase.com)'s free tier through its REST API (no SDK).

1. Create a Supabase project, open **SQL Editor**, paste and run [`supabase/schema.sql`](supabase/schema.sql).
   It creates the `guesses` table with row-level security: anyone may add a guess for today and read
   guesses; nobody can edit or delete them through the API; one guess per browser per object.
2. Copy the *Project URL* (`https://<project-id>.supabase.co`, also under **Settings → Data API**) and the
   **Publishable key** (`sb_publishable_…`, under **Settings → API Keys**; older projects call it the *anon public* key).
   Never use the secret key.
3. In the GitHub repository: **Settings → Secrets and variables → Actions → Variables**, add
   `SUPABASE_URL` and `SUPABASE_ANON_KEY`, then re-run the deploy workflow.
   Locally, put `VITE_SUPABASE_URL=…` and `VITE_SUPABASE_ANON_KEY=…` in `.env.local`.

Without these variables the feature is simply off. In development, add `?demoPlayers` to the URL to see the
results page with synthetic guesses.

### Adding things

* **A museum:** write `scripts/ingest/adapters/<id>.ts` returning `SourceRecord`s, add the id to `MuseumId` (`shared/types.ts`), `MUSEUMS` in `build-dataset.ts`, `run.ts`, the About page, and a `museum.<id>` message in each locale.
* **A language:** add it to `LANGS`, create `src/i18n/<lang>.ts` typed as `Messages`, register it in `src/i18n/index.tsx`, and add the language to the `Localized` names in `shared/periods.ts` and `shared/gazetteer.ts`. The tests fail until every key and name is present.
* **A period or place:** add it to `shared/periods.ts` / `shared/gazetteer.ts` with names in all languages and match patterns; re-run `build:dataset`.

## Status and next steps

* NPM Taipei is integrated (93,725 records → 8,756 fully playable). Its API only answers Taiwanese IP addresses, so re-ingest over a Taiwan VPN. NPM images are capped at 600 px (see DATA_SOURCES.md); fetching IIIF manifests for playable objects would allow deep zoom.
* Most Ming/Qing NPM porcelain is placed at Jingdezhen by inference from the reign dating (stated on the answer screen). The daily selector rotates across category × attribution type × region so these don't dominate.
* The Met harvest is resumable; re-run `npm run ingest:met` until complete, then `npm run data`.
* Historical territory layers (Tang empire, Northern/Southern Song) are not yet drawn; the map currently uses modern provinces and rivers. Candidate data: CHGIS (check licence).
* Most museum descriptions exist in only one language; the UI says so. Curated, reviewed translations of descriptions are a content task for later.
* Phase 4: accounts/streaks/leaderboards, Art Institute of Chicago adapter, chronology-only daily mode.

Map data: [Natural Earth](https://www.naturalearthdata.com/) (public domain). Not affiliated with any museum.
