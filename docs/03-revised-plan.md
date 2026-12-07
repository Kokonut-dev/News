# Stage 3: Revised Architecture & Editorial Design Plan — "PARALLAX" (Cross-Spectrum Wire & Framing Ledger)

## 1. How Research Changed the Plan
Based on peer critiques from the *Columbia Journalism Review*, *PLOS ONE* blindspot studies, Ad Fontes's 2D model, Tangle's steelman discipline, and Kagi Kite's transparent metadata, we are revising our initial plan in seven concrete ways:

1. **Unpaywalled Structural Transparency (Ownership + Reporting Standards):**
   - Instead of hiding ownership and reliability behind paywalls like Ground News, **every outlet and every story card openly surfaces Ownership Structure** (e.g., *Publicly Traded*, *Billionaire/Private*, *Nonprofit Trust*, *Public/State Broadcaster*, *Employee/Independent*) and **Reporting Practice Score** (*Original Wire / Primary Docs*, *Standard Reporting*, *Opinion / Commentary Desk*).
2. **Article-Level Framing & News-vs-Opinion Separation:**
   - Rather than pretending a single publisher score defines every article, each article item distinguishes **Desk Type** (`News Reporting`, `Analysis`, `Editorial / Opinion`, `Investigative`) AND highlights **Article-Specific Framing Indicators** (loaded phrasing, headline emphasis, primary sources cited).
3. **Triangulated Story Anatomy (Replacing Generic Summaries):**
   - Every clustered story separates:
     - **Agreed Baseline Facts:** Concrete dates, votes, figures, and primary-source quotes confirmed across ideological lines.
     - **Left / Center / Right Framing Synthesis:** How each camp contextualizes the event (Tangle-style steelmanning at aggregator scale).
     - **Omission Ledger ("What Each Side Leaves Out"):** Specific context emphasized by one camp and omitted or buried at paragraph 18 by another.
     - **Terminology Diff (Lexicon Table):** Side-by-side comparison of contested terms used in actual headlines (e.g., *"3% Digital Levy"* vs. *"Brussels Tech Tariff"*; *"Ceasefire Violations"* vs. *"Counter-Terror Strike"*).
4. **2D Source Positioning Plot (Lean × Reporting Rigor):**
   - Alongside the horizontal coverage distribution bar, each story offers an inspectable **2D Dispersion Matrix** (Horizontal: Economic/Political Lean; Vertical: Primary Fact Reporting vs. Interpretive/Opinion Spin) so readers never confuse "50/50 Left-Right split" with "factual accuracy."
5. **Rigorous "Coverage Asymmetry" (Fixing Blindspots):**
   - Rename sensationalized "Blindspots" to **Coverage Asymmetry**, and attach a **Sourcing Verification Badge** (`Multi-Source Verified`, `Primary Document Backed`, `Single-Source / Developing`) plus a plain-English note explaining *why* coverage is asymmetric (e.g., regional relevance, ideological priority, or pending verification).
6. **Transparent Rater Provenance + Local Calibration:**
   - In the **Source Ledger**, instead of a mysterious composite badge, display the underlying independent assessments (AllSides, Ad Fontes, MBFC, Editorial Desk Audit), ownership parent, funding model, country of origin, and allow the reader to inspect or locally adjust an outlet's placement with full reset capability.
7. **Live Custom RSS & URL Ingestion + Algorithmic Clustering:**
   - Ship a real Node/Express + TypeScript backend and frontend clustering engine:
     - Curated multi-spectrum edition grounded in December 2026 world/policy/tech/economic stories so the full comparative experience works reliably offline or behind strict firewalls.
     - **Live RSS / Headline Studio ("Ingest & Cluster")**: Users can paste custom RSS XML, JSON feeds, or raw multi-outlet headlines/articles to run real lexical framing analysis (loaded-term detection, desk classification, Jaccard/TF-IDF token clustering) and add live clusters directly into the wire.

---

## 2. Explicit Anti-AI UI & Aesthetic Specification
To honor the requirement for a **clean UI that explicitly avoids AI conventions**:

### Strictly Forbidden (Zero Tolerance)
- No sparkle icons (`✨`), magic wands, robot avatars, or pulsing "AI Summary" / "Smart Insights" callouts.
- No purple/indigo/cyan neon gradients, glassmorphic dark-mode blur cards, or glowing borders.
- No rounded pill-soup tags everywhere or Bento-box SaaS marketing grids.
- No conversational "Ask AI about this story" chat drawers.
- No generic `Inter`-on-slate-900 SaaS dashboard styling.

### Chosen Visual Language: **Modern Broadsheet & Swiss Wire Service**
Inspired by *Financial Times*, *The Economist*, *Reuters Wire*, and classic Swiss typographic grids:
- **Surface Palette:** Warm archival newsprint paper (`#F6F4EF`), crisp crisp-white reading sheets (`#FDFCFA`), hairline rules (`#D6D2C8`), and deep carbon ink (`#141413`) with muted slate-graphite secondary ink (`#57554F`). Optional "Late Edition (Ink)" dark paper theme (`#151513` warm charcoal, `#EAE6DD` bone text) without neon accents.
- **Typography:**
  - *Headlines & Story Titles:* Editorial serif (`Newsreader` / `Georgia` fallback) with tight, authoritative tracking and crisp optical sizing.
  - *UI Chrome & Body Copy:* Clean humanist grotesque (`Source Sans 3` / system-ui) for effortless legibility.
  - *Data, Percentages, Timestamps & Wire Codes:* Tabular monospace (`JetBrains Mono` / `ui-monospace`) with `font-variant-numeric: tabular-nums`.
- **Spectrum Color Coding (Muted Ink Pigments, Not Neon Primary Colors):**
  - `Left`: Deep Prussian Blue (`#1D4E89`)
  - `Lean Left`: Muted Steel Blue (`#4A7C9B`)
  - `Center`: Warm Slate / Ochre-Umber (`#6B665E`)
  - `Lean Right`: Muted Terracotta (`#B85D43`)
  - `Right`: Deep Crimson Rust (`#8F2D24`)
- **Information Architecture:**
  - **Top Masthead:** Edition date, wire status, active coverage metrics, search (`/` shortcut), and primary navigation tabs:
    1. **The Wire (Front Page):** Lead cross-spectrum dispatch, filterable story clusters by desk (World, Policy, Economy, Tech & Science, Security), quick headline-comparison toggle right on cards, and Coverage Asymmetry rail.
    2. **Side-by-Side Desk (Story Deep Dive):** Full comparative dossier with Headline Matrix (Left / Center / Right columns), Agreed Baseline Facts vs. Divergent Framing, Omission Ledger, Terminology Diff table, 2D Lean-vs-Rigor scatter plot, Ownership breakdown bar, and filterable full source list.
    3. **Coverage Asymmetry (Blindspot Audit):** Dedicated view separating *Left-Skewed Coverage* and *Right-Skewed Coverage* with mandatory Sourcing Rigor filters so weak stories aren't conflated with buried scoops.
    4. **Source & Ownership Ledger:** Searchable, sortable directory of 30+ global outlets showing individual rating methodologies, news-vs-opinion split, parent company/billionaire/public funding transparency, country, and local calibration overrides.
    5. **Wire Desk (Custom Ingest & Framing Analyzer):** Interactive tool where editors/readers can paste headlines, article excerpts, or RSS XML to test how the lexical framing detector and Jaccard/TF-IDF event clusterer group stories and flag loaded language in real time.
    6. **Reading Ledger (Local Diet):** Private, zero-tracking local ledger showing the reader's session coverage balance across leanings, ownership types, and reporting rigor.

---

## 3. Technical Stack
- **Frontend:** React 19 + TypeScript + Vite, semantic custom CSS / clean utility primitives with CSS custom properties (no heavy component library bloat), Lucide minimal 1.5px stroke icons used sparingly like editorial glyphs.
- **Backend / API:** Node.js + Express (integrated cleanly or proxied via Vite on `0.0.0.0`) providing `/api/stories`, `/api/sources`, `/api/analyze` (real deterministic NLP framing + clustering engine), and `/api/ingest-rss` (XML RSS parser + automatic source domain matching & event clustering).
- **Testing & Verification:** Vitest unit tests for the clustering, framing-lexicon detector, blindspot asymmetry formula, and API endpoints + live end-to-end browser verification.
