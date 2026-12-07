# PARALLAX — Cross-Spectrum Wire & Framing Ledger

A cross-spectrum news aggregator and media-framing comparison platform designed to improve on first-generation bias aggregators (*Ground News*, *AllSides*) through unpaywalled ownership transparency, article-level News-vs-Opinion separation, agreed-fact triangulation, omission auditing, and lexical word-choice comparisons.

## Documentation & Design Stages

- [`docs/01-initial-plan.md`](docs/01-initial-plan.md) — Stage 1: Initial Product Plan
- [`docs/02-peer-research.md`](docs/02-peer-research.md) — Stage 2: Peer Research & Gap Audit (*Ground News*, *AllSides*, *Tangle*, *The Flip Side*, *Ad Fontes Media*, *Kagi Kite*)
- [`docs/03-revised-plan.md`](docs/03-revised-plan.md) — Stage 3: Revised Architecture & Non-AI Broadsheet Editorial Specification

## Key Capabilities

1. **Front Wire & Inline 3-Camp Headline Comparison:** Compare Left, Center/Wire, and Right headlines side-by-side right from the front page or inside a full comparative dossier.
2. **Agreed Baseline Facts vs. Omission Audit:** Separates corroborated primary-source facts from each political camp's framing synthesis and explicitly highlights what each side leaves out.
3. **Contested Terminology (Lexicon Diff):** Side-by-side comparison of loaded phrases used across ideological camps alongside neutral wire alternatives.
4. **2D Dispersion Matrix (Framing Axis × Reporting Rigor):** Plots every dispatch on two orthogonal axes so partisan balance is never conflated with factual rigor, distinguishing straight News Reporting circles from Opinion/Editorial squares.
5. **Coverage Asymmetry ("Blindspot") with Verification Guardrails:** Surfaces stories covered predominantly by one side while attaching mandatory primary-source provenance badges and a one-click filter to exclude developing single-source claims.
6. **Unpaywalled Source & Ownership Ledger:** Full directory of 28 global outlets exposing ultimate parent owners (nonprofit trusts, billionaire holdings, public corporations, wire cooperatives, state broadcasters), disaggregated rater scores (*AllSides*, *Ad Fontes*, *MBFC*), and local reader calibration overrides.
7. **Live RSS XML & Multi-Outlet Clustering Desk:** Deterministic Jaccard similarity event clusterer and lexical framing auditor via `/api/analyze`, `/api/cluster`, and `/api/ingest-rss`.
8. **Zero-Tracking Local Reading Ledger:** Tracks your personal coverage balance, reporting rigor average, and opinion-desk ratio strictly in browser `localStorage`.

## Running Locally

```bash
npm install
npm run dev      # Starts Express API (:3001) + Vite Broadsheet UI (:5173)
npm test         # Runs Vitest suite on framing & clustering engine
npm run build    # Production TypeScript & Vite bundle
```
