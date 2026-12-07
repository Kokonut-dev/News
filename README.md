# PARALLAX — Cross-Spectrum Wire & Framing Ledger

A full-stack, SQLite-persisted cross-spectrum news aggregator and media-framing comparison platform designed to improve on first-generation bias aggregators (*Ground News*, *AllSides*) through unpaywalled ownership transparency, article-level News-vs-Opinion separation, agreed-fact triangulation, omission auditing, and lexical word-choice comparisons.

## Documentation & Design Stages

- [`docs/01-initial-plan.md`](docs/01-initial-plan.md) — Stage 1: Initial Product Plan
- [`docs/02-peer-research.md`](docs/02-peer-research.md) — Stage 2: Peer Research & Gap Audit (*Ground News*, *AllSides*, *Tangle*, *The Flip Side*, *Ad Fontes Media*, *Kagi Kite*)
- [`docs/03-revised-plan.md`](docs/03-revised-plan.md) — Stage 3: Revised Architecture & Non-AI Broadsheet Editorial Specification

## Full-Fledged Production Capabilities

1. **SQLite WAL Persistence (`server/db.ts`):** Native `node:sqlite` storage engine (`data/parallax.sqlite`) persisting event clusters, raw deduplicated dispatches, and RSS subscription state across server restarts.
2. **Background Live URL RSS Poller & Feed Registry (`server/poller.ts`, `shared/defaultFeeds.ts`):** Pre-seeded with **28 real public RSS/Atom feeds** across Left, Center, and Right newsrooms (including separate WSJ World News and WSJ Opinion feeds), automatic 15-minute scheduled polling, on-demand per-feed or batch polling, and full UI subscription management (`GET/POST/PATCH/DELETE /api/feeds`, `POST /api/feeds/poll`).
3. **Hybrid TF-IDF Cosine + Entity-Overlap Event Clustering (`shared/analyzer.ts`):** Groups incoming multi-outlet RSS dispatches into unified event clusters, auto-classifies desks, extracts cross-corroborated proper entities/figures, computes camp-specific omission signals, and flags 55+ loaded partisan vocabulary patterns with neutral wire replacements.
4. **Full Central Articles — Deterministic, Source-Grounded Synthesis (`shared/synthesis.ts`, `src/components/ArticleView.tsx`):** Every story cluster can be opened as a **complete, original news article** written in a single neutral voice. It is generated deterministically from the cluster's verified material — agreed baseline facts, the three attributed camp syntheses, the omission audits, the lexicon diff, and the source ledger — so no claim appears that is not corroborated in the linked reporting. Each article discloses: a provenance & rigor audit (desk mix, ownership mix, average rigor, primary-source citations), an explicit "How bias was adjusted" panel, a full source appendix with direct links and per-source lean/rigor/desk labels, topic tags extracted from entities, a reading-time estimate, print-optimized layout, and clipboard export. No LLM and no hallucinated quotes — every paragraph is traceable to the linked outlets. **Optional free LLM upgrade:** readers can regenerate the article in-editor with Chrome's on-device Gemini Nano, an in-browser WebLLM (Llama 3.2 3B, one-time ~1.9 GB download), Gemini/Groq/OpenRouter free tiers with their own browser-stored keys, or local Ollama. All routes use a strictly grounded prompt (`shared/llm-prompt.ts`) — the model receives only the verified cluster bundle, is forbidden from inventing claims, and must attribute camp framings. AI versions are labeled as such with one-click revert to the verified template.
5. **Hierarchical Navigation & Transitions:** The UI now reads as a strict newspaper hierarchy — **Front Wire → Sections → Story** — with a skip-link, semantic landmarks, breadcrumb trails (Wire › Desk › Story), a Sections directory (`/sections`) indexing all five desks with counts and latest stories, story-level view switching (Full Central Article ↔ Framing Dossier), focus management on view change, and buttery `framer-motion` page transitions that respect `prefers-reduced-motion`.
6. **Accessibility (WCAG 2.1 AA):** AA-verified color contrast in both Paper and Ink themes, `:focus-visible` outlines everywhere, keyboard-first interactions (headline buttons, breadcrumb buttons, `aria-current` nav, `aria-pressed` filters, labeled form controls and `role="status"` live regions), skip-to-content link, semantic `nav`/`main`/`aside`/`header`/`footer` landmarks, print stylesheet, and reduced-motion support.
7. **Proper Article Categorisation:** Every cluster is filed under one of five newsroom desks (World, Policy & Law, Economy & Trade, Tech & Security, Climate & Health) with desk filters on the wire, a Sections directory with per-desk counts and descriptions, per-article **topic tags** extracted from proper-noun/figure entities, and desk separation (News vs. Opinion) shown at the article level.
8. **Front Wire & Inline 3-Camp Headline Comparison:** Compare Left, Center/Wire, and Right headlines side-by-side right from the front page or inside a full comparative dossier.
9. **Agreed Baseline Facts, Omission Audit & Lexicon Diff:** Separates corroborated primary-source facts from each political camp's synthesis, explicitly highlights omitted context, and compares contested terminology side-by-side.
10. **2D Dispersion Matrix (Framing Axis × Reporting Rigor):** Plots every dispatch on two orthogonal axes so partisan balance is never conflated with factual rigor, distinguishing straight News Reporting circles from Opinion/Editorial squares.
11. **Coverage Asymmetry ("Blindspot") with Verification Guardrails:** Surfaces stories covered predominantly by one side while attaching mandatory primary-source provenance badges and a one-click filter to exclude developing single-source claims.
12. **Unpaywalled Source & Ownership Ledger + Local Calibration:** Full directory of 28 global outlets exposing ultimate parent owners, funding models, disaggregated rater scores (*AllSides*, *Ad Fontes*, *MBFC*), and local reader calibration overrides alongside a zero-tracking `localStorage` **Reading Ledger**.

## Running 100% Free on GitHub Web (GitHub Pages + GitHub Actions)

PARALLAX is architected to run **purely off GitHub Web with zero backend servers to host**:

1. Merge this branch into `main`.
2. In your GitHub repository, open **Settings → Pages** and set **Build and deployment → Source** to **GitHub Actions**.
3. The workflow [`.github/workflows/deploy-pages.yml`](.github/workflows/deploy-pages.yml) runs automatically on every push to `main`, every **30 minutes** on schedule (`cron: '*/30 * * * *'`), or anytime you click **Actions → Deploy PARALLAX Live Wire to GitHub Pages → Run workflow**:
   - GitHub's runner executes `npm run build:pages` (`scripts/build-static-wire.ts`), fetching live RSS/Atom XML from all **28 global outlets** without browser CORS limits.
   - It clusters breaking stories via hybrid TF-IDF cosine + entity overlap, writes `./live-wire.json` and `./media-sources.json`, compiles the Vite app with relative subpath routing (`base: './'`), and deploys straight to `https://<your-username>.github.io/News/`.
   - On GitHub Pages, the browser UI automatically hydrates `./live-wire.json` and runs interactive headline framing audits, custom RSS XML parsing (`DOMParser`), source calibration, and reading-diet tracking 100% client-side.

## Running Locally or Self-Hosted with SQLite

```bash
npm install
npm run dev      # Starts Express + SQLite + RSS Poller (:3001) & Vite Broadsheet UI (:5173)
npm test         # Runs Vitest suite (clustering, framing lexicon, SQLite persistence & HTTP RSS poller)
npm run build    # Production TypeScript & Vite bundle
npm start        # Runs single-port production server on 0.0.0.0:3001
```
