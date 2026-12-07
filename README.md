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
4. **Front Wire & Inline 3-Camp Headline Comparison:** Compare Left, Center/Wire, and Right headlines side-by-side right from the front page or inside a full comparative dossier.
5. **Agreed Baseline Facts, Omission Audit & Lexicon Diff:** Separates corroborated primary-source facts from each political camp's synthesis, explicitly highlights omitted context, and compares contested terminology side-by-side.
6. **2D Dispersion Matrix (Framing Axis × Reporting Rigor):** Plots every dispatch on two orthogonal axes so partisan balance is never conflated with factual rigor, distinguishing straight News Reporting circles from Opinion/Editorial squares.
7. **Coverage Asymmetry ("Blindspot") with Verification Guardrails:** Surfaces stories covered predominantly by one side while attaching mandatory primary-source provenance badges and a one-click filter to exclude developing single-source claims.
8. **Unpaywalled Source & Ownership Ledger + Local Calibration:** Full directory of 28 global outlets exposing ultimate parent owners, funding models, disaggregated rater scores (*AllSides*, *Ad Fontes*, *MBFC*), and local reader calibration overrides alongside a zero-tracking `localStorage` **Reading Ledger**.

## Running Locally or in Production

```bash
npm install
npm run dev      # Starts Express + SQLite + RSS Poller (:3001) & Vite Broadsheet UI (:5173)
npm test         # Runs Vitest suite (clustering, framing lexicon, SQLite persistence & HTTP RSS poller)
npm run build    # Production TypeScript & Vite bundle
npm start        # Runs single-port production server on 0.0.0.0:3001
```
