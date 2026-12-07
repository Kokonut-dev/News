# Stage 1: Initial Product Plan — Cross-Spectrum News Aggregator

## 1. Vision
Build a multi-source news aggregator that clusters reporting on the same real-world events from publications across the political spectrum, exposes how each outlet frames the story, and helps readers inspect what is happening beneath the headlines.

## 2. Core Goals (Pre-Research Baseline)
1. **Event-Based Story Clustering:** Group articles from diverse outlets into unified story dispatches rather than presenting an chronological stream of isolated links.
2. **Political Lean Comparison:** Map outlets along a 5-point spectrum (`Left`, `Lean Left`, `Center`, `Lean Right`, `Right`) and show the distribution of coverage per story.
3. **Coverage Gap ("Blindspot") Detection:** Surface stories heavily covered by one side of the political spectrum while receiving minimal coverage from the other.
4. **Live Ingestion + Curated Depth:** Provide an RSS ingestion & TF-IDF/Jaccard clustering engine capable of grouping incoming RSS items, paired with rich multi-outlet analytical dispatches.
5. **Reader Diet Awareness:** Let readers see which outlets and leanings they actually read during a session, stored locally in the browser without tracking.
6. **Clean, Non-AI Editorial Interface:** Reject modern SaaS/AI UI tropes (purple gradients, glow cards, "AI Insights" sparkles, chat widgets, pill soup) in favor of classic, high-density print/wire-service typography and Swiss grid discipline.

## 3. Open Questions Entering Research
- Why do media-literacy researchers and journalists criticize Ground News and AllSides?
- Which critical features do existing platforms lock behind expensive paywalls?
- Does a publisher-level Left/Right bar actually tell a reader how *this specific article* is framed, or does it create a false sense of accuracy?
- How do peers like Tangle, The Flip Side, Ad Fontes Media, AllSides, and Kagi News (Kite) approach bias, brevity, and editorial clarity?
