# Stage 2: Peer Research & Competitive Analysis

## 1. Landscape Overview
Cross-spectrum news products generally take one of three approaches:
1. **Outlet-Rating Aggregators:** Group thousands of links and tag each publisher with a political lean score (*Ground News, AllSides*).
2. **Argument Synthesizers:** Present the strongest arguments from different camps on one issue per day (*Tangle, The Flip Side, Semafor's Room for Disagreement*).
3. **High-Signal Daily Briefings:** Distill open RSS feeds into a finite, zero-tracking daily briefing (*Kagi News / Kite, 1440*).

---

## 2. Peer-by-Peer Breakdown

### A. Ground News
- **How it works:** Aggregates articles into event clusters, displays a Left / Center / Right "Bias Bar" by averaging third-party ratings (AllSides, Ad Fontes Media, Media Bias/Fact Check), and highlights "Blindspot" stories covered predominantly by one side.
- **Pros:**
  - High coverage breadth and clear visual shorthand for *who* is covering an event.
  - Ownership categories (conglomerate, billionaire, state-backed, independent) add structural media context.
  - Blindspot feed exposes asymmetric story selection.
- **Cons & Structural Flaws (Identified in Columbia Journalism Review, PLOS ONE studies, and media-literacy audits):**
  1. **Paywalls the Most Essential Context:** Reporting reliability ("Factuality") requires a $39.99/yr plan and media ownership requires a $99.99/yr Vantage plan. Free users see *only* Left/Center/Right bars—training readers to treat political balance as a proxy for truth.
  2. **Publisher Score != Article Framing:** Ground News's own methodology admits ratings apply to the *publication as a whole*, not the article in front of you. For example, *The Wall Street Journal* news desk vs. editorial board have vastly different leanings, yet one static badge flattens them.
  3. **Balance != Accuracy:** A false rumor covered equally by Left and Right outlets looks "balanced," while a deeply investigated scoop reported by one side looks "skewed."
  4. **Blindspot False Equivalency:** Researchers found that "Blindspot" feeds frequently surface stories ignored by the other side *because the underlying claim was poorly sourced or unverified*—not because of partisan censorship.
  5. **Opaque Composite Averaging:** Averaging AllSides, Ad Fontes, and MBFC hides sharp disagreements between those raters and conceals *why* a publisher earned its score.
  6. **US-Centric 1D Axis:** Collapsing international outlets (e.g., *Al Jazeera*, *Der Spiegel*, *Financial Times*, *Nikkei*) onto an American Democrat-vs-Republican bar distorts economic vs. geopolitical vs. establishment axes.

### B. AllSides
- **How it works:** Uses blind reader surveys + multi-partisan editorial panels to place outlets on a 5-point scale, curating side-by-side "Headline Roundups" (one Left, one Center, one Right).
- **Pros:**
  - Side-by-side headline comparison immediately reveals framing differences.
  - Distinguishes news vs. opinion desks for several major papers (e.g., WSJ News vs. WSJ Opinion).
  - Explicit taxonomy of bias types (spin, word choice, bias by omission, sensationalism).
- **Cons:**
  - Low coverage volume (only a handful of human-curated roundups per day).
  - Cluttered, ad-heavy portal layout that feels dated and distracting.
  - Categorical labels trade precision for broad buckets; primarily focused on US written web outlets.

### C. Tangle & The Flip Side
- **How it works:** Daily deep-dives into a single contentious topic: neutral baseline facts, "What the Left is saying," "What the Right is saying," and (in Tangle) a clearly labeled editor's take.
- **Pros:**
  - Steelmans the *strongest* arguments from each camp rather than cherry-picking outrage bait.
  - Careful attention to contested terminology (explaining *why* one side says "undocumented immigrant" vs. "illegal alien," or "digital levy" vs. "tariff").
- **Cons:**
  - Covers only one story per day—cannot serve as a comprehensive news aggregator across world, markets, science, and policy.

### D. Ad Fontes Media
- **How it works:** Plots outlets and individual articles on a 2D Cartesian plane (Horizontal: Left-to-Right bias; Vertical: Original Fact Reporting down to Fabricated/Inaccurate).
- **Pros:**
  - Crucial insight: **Bias and Reporting Rigor are orthogonal axes**, not a single line.
- **Cons:**
  - Visualized as an overcrowded logo chart that is unusable for daily news reading.
  - Critiqued by analysts for opaque weighting between loaded language and factual accuracy.

### E. Kagi News (Kite)
- **How it works:** Open-source RSS aggregation from community-curated feeds, organized into clean topical briefings with transparent `media_data.json` ownership/country metadata and zero user tracking.
- **Pros:**
  - Respects reader time and privacy; finite, calm, non-addictive reading experience.
  - Transparent source metadata (country, owner, funding typology).
- **Cons:**
  - Does not provide side-by-side ideological framing comparisons, lexical framing diffs, or blindspot analysis.

---

## 3. Summary Gap Matrix: What Every Existing Peer Misses

| Capability | Ground News | AllSides | Tangle | Kagi Kite | **Our Opportunity** |
| :--- | :---: | :---: | :---: | :---: | :--- |
| **Ownership & Funding Openly Visible** | Paywalled ($100/yr) | Partial | N/A | Yes | **100% open on every source card & ledger** |
| **News vs. Opinion Desk Separation** | Rare | Partial | Yes | No | **Explicitly separate News vs. Editorial/Opinion per article** |
| **Agreed Facts vs. Disputed Framing** | Generic summary | Summary | Manual (1/day) | Summary | **Structured "Verified Core" vs. "Where Coverage Diverges"** |
| **Lexical / Word-Choice Comparison** | None | Static guide | Occasional | None | **Per-story Framing Lexicon showing exact loaded terms by camp** |
| **Omission Auditing ("What's Left Out")** | None | None | Implicit | None | **Explicit "Omitted Context" per camp (Left/Center/Right)** |
| **Blindspot Verification Guardrail** | Weak (<35% low-fact rule) | None | N/A | N/A | **Distinguish "Underreported High-Rigor Story" vs. "Unverified Claim"** |
| **Transparent Rater Provenance** | Hidden average | Single method | Editorial | None | **Show individual rater breakdown + let reader override locally** |
| **UI Discipline** | Cluttered app cards | Ad-heavy | Newsletter | Clean | **Broadsheet / wire-service precision, zero AI clichés** |
