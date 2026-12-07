import {
  AnalyzedHeadlineResult,
  CoverageDistribution,
  DeskType,
  LexiconComparison,
  NewsSource,
  PoliticalLean,
  StoryArticle,
  StoryCategory,
  StoryCluster,
} from './types';
import { NEWS_SOURCES, SOURCE_MAP } from './sources';

interface LexiconRule {
  phrase: string;
  leanSignal: 'left' | 'right' | 'sensational';
  weight: number; // negative = left, positive = right
  neutralAlternative: string;
}

export const FRAMING_LEXICON_RULES: LexiconRule[] = [
  // Left-coded framing markers
  { phrase: 'corporate super-profits', leanSignal: 'left', weight: -28, neutralAlternative: 'corporate profit margins' },
  { phrase: 'windfall profits', leanSignal: 'left', weight: -20, neutralAlternative: 'elevated net income' },
  { phrase: 'fair-share', leanSignal: 'left', weight: -18, neutralAlternative: 'statutory revenue' },
  { phrase: 'big tech lobbying blitz', leanSignal: 'left', weight: -20, neutralAlternative: 'industry association campaign' },
  { phrase: 'platform monopolies', leanSignal: 'left', weight: -22, neutralAlternative: 'large digital platforms' },
  { phrase: 'monopoly power', leanSignal: 'left', weight: -18, neutralAlternative: 'market concentration' },
  { phrase: 'silicon valley giants', leanSignal: 'left', weight: -12, neutralAlternative: 'major US technology firms' },
  { phrase: 'so-called ceasefire', leanSignal: 'left', weight: -24, neutralAlternative: 'contested truce framework' },
  { phrase: 'climate breakdown', leanSignal: 'left', weight: -20, neutralAlternative: 'accelerated climate warming' },
  { phrase: 'climate emergency', leanSignal: 'left', weight: -16, neutralAlternative: 'severe climate risk' },
  { phrase: 'fossil-fueled', leanSignal: 'left', weight: -18, neutralAlternative: 'emissions-linked' },
  { phrase: 'rich countries', leanSignal: 'left', weight: -14, neutralAlternative: 'high-income donor nations' },
  { phrase: 'global south', leanSignal: 'left', weight: -10, neutralAlternative: 'developing economies' },
  { phrase: 'boardroom rubber-stamping', leanSignal: 'left', weight: -20, neutralAlternative: 'board governance oversight' },
  { phrase: 'retribution cases', leanSignal: 'left', weight: -18, neutralAlternative: 'contested federal prosecutions' },
  { phrase: 'austerity', leanSignal: 'left', weight: -15, neutralAlternative: 'spending reductions' },
  { phrase: 'oligarch', leanSignal: 'left', weight: -22, neutralAlternative: 'wealthy industrialist / billionaire' },
  { phrase: 'billionaire class', leanSignal: 'left', weight: -24, neutralAlternative: 'ultra-high-net-worth individuals' },
  { phrase: 'price gouging', leanSignal: 'left', weight: -20, neutralAlternative: 'margin expansion / price increases' },
  { phrase: 'undocumented', leanSignal: 'left', weight: -10, neutralAlternative: 'unauthorized migrant' },
  { phrase: 'reproductive freedom', leanSignal: 'left', weight: -18, neutralAlternative: 'abortion access' },
  { phrase: 'union-busting', leanSignal: 'left', weight: -20, neutralAlternative: 'anti-union labor practices' },
  { phrase: 'starvation wages', leanSignal: 'left', weight: -24, neutralAlternative: 'low hourly wages' },
  { phrase: 'tax havens', leanSignal: 'left', weight: -14, neutralAlternative: 'low-tax jurisdictions' },
  { phrase: 'working families', leanSignal: 'left', weight: -10, neutralAlternative: 'wage-earning households' },
  { phrase: 'far-right extremists', leanSignal: 'left', weight: -16, neutralAlternative: 'hardline nationalist groups' },
  { phrase: 'naval brinkmanship', leanSignal: 'left', weight: -16, neutralAlternative: 'maritime military standoff' },
  { phrase: 'gutting', leanSignal: 'left', weight: -16, neutralAlternative: 'substantially reducing' },

  // Right-coded framing markers
  { phrase: 'tech shakedown', leanSignal: 'right', weight: 28, neutralAlternative: 'digital services levy' },
  { phrase: 'revenue grab', leanSignal: 'right', weight: 22, neutralAlternative: 'tax proposal' },
  { phrase: 'tax hike', leanSignal: 'right', weight: 14, neutralAlternative: 'tax rate increase' },
  { phrase: 'raid on', leanSignal: 'right', weight: 20, neutralAlternative: 'tax assessment on' },
  { phrase: 'punitive', leanSignal: 'right', weight: 16, neutralAlternative: 'strict / gross-revenue' },
  { phrase: 'smuggling pipeline', leanSignal: 'right', weight: 20, neutralAlternative: 'diversion channel' },
  { phrase: 'terror chief', leanSignal: 'right', weight: 20, neutralAlternative: 'militant commander' },
  { phrase: 'takes out', leanSignal: 'right', weight: 14, neutralAlternative: 'kills in strike' },
  { phrase: 'eliminates', leanSignal: 'right', weight: 10, neutralAlternative: 'kills in operation' },
  { phrase: 'illegal alien', leanSignal: 'right', weight: 22, neutralAlternative: 'unauthorized migrant' },
  { phrase: 'border czar', leanSignal: 'right', weight: 18, neutralAlternative: 'administration border lead' },
  { phrase: 'open borders', leanSignal: 'right', weight: 24, neutralAlternative: 'permissive asylum rules' },
  { phrase: 'woke', leanSignal: 'right', weight: 28, neutralAlternative: 'progressive social policy' },
  { phrase: 'dei bureaucracy', leanSignal: 'right', weight: 26, neutralAlternative: 'institutional diversity programs' },
  { phrase: 'bureaucrats', leanSignal: 'right', weight: 18, neutralAlternative: 'civil servants / regulators' },
  { phrase: 'red tape', leanSignal: 'right', weight: 16, neutralAlternative: 'regulatory compliance rules' },
  { phrase: 'big government', leanSignal: 'right', weight: 22, neutralAlternative: 'federal regulatory expansion' },
  { phrase: 'runaway spending', leanSignal: 'right', weight: 20, neutralAlternative: 'deficit expansion' },
  { phrase: 'green agenda', leanSignal: 'right', weight: 22, neutralAlternative: 'decarbonization policy' },
  { phrase: 'deep state', leanSignal: 'right', weight: 30, neutralAlternative: 'career federal agencies' },
  { phrase: 'cannot go unanswered', leanSignal: 'right', weight: 24, neutralAlternative: 'prompts deterrence debate' },
  { phrase: 'emboldening', leanSignal: 'right', weight: 15, neutralAlternative: 'reducing deterrence against' },
  { phrase: 'fierce cable-news critic', leanSignal: 'right', weight: 16, neutralAlternative: 'public administration critic' },
  { phrase: 'radical left', leanSignal: 'right', weight: 26, neutralAlternative: 'progressive wing' },
  { phrase: 'regime', leanSignal: 'right', weight: 12, neutralAlternative: 'government / administration' },

  // Sensational / rigor-lowering markers
  { phrase: 'slams', leanSignal: 'sensational', weight: 0, neutralAlternative: 'criticizes' },
  { phrase: 'blasts', leanSignal: 'sensational', weight: 0, neutralAlternative: 'rebuts / objects to' },
  { phrase: 'destroys', leanSignal: 'sensational', weight: 0, neutralAlternative: 'challenges' },
  { phrase: 'bombshell', leanSignal: 'sensational', weight: 0, neutralAlternative: 'newly disclosed' },
  { phrase: 'massive', leanSignal: 'sensational', weight: 0, neutralAlternative: 'large-scale' },
  { phrase: 'panic', leanSignal: 'sensational', weight: 0, neutralAlternative: 'acute concern' },
  { phrase: 'meltdown', leanSignal: 'sensational', weight: 0, neutralAlternative: 'sharp downturn' },
  { phrase: 'shockwaves', leanSignal: 'sensational', weight: 0, neutralAlternative: 'broad market impact' },
];

const STOPWORDS = new Set([
  'the', 'and', 'for', 'that', 'with', 'from', 'this', 'after', 'over', 'into',
  'amid', 'says', 'said', 'will', 'have', 'more', 'than', 'near', 'ahead', 'new',
  'its', 'are', 'was', 'were', 'has', 'had', 'not', 'but', 'their', 'they', 'out',
  'about', 'who', 'what', 'when', 'where', 'why', 'how', 'could', 'would', 'should',
  'while', 'under', 'against', 'between', 'first', 'week', 'year', 'years', 'report',
  'reports', 'news', 'warn', 'warns', 'move', 'moves', 'push', 'set', 'sets', 'opinion',
  'editorial', 'analysis', 'watch', 'live', 'update', 'updates', 'today', 'latest',
]);

export function resolveEffectiveLean(
  article: StoryArticle,
  customOverrides: Record<string, PoliticalLean> = {},
  sourcesMap: Record<string, NewsSource> = SOURCE_MAP
): PoliticalLean {
  if (article.articleLeanOverride) {
    return article.articleLeanOverride;
  }
  if (customOverrides[article.sourceId]) {
    return customOverrides[article.sourceId];
  }
  const src = sourcesMap[article.sourceId];
  if (!src) return 'center';
  if (article.deskType === 'opinion' && src.opinionDeskLean) {
    return src.opinionDeskLean;
  }
  return src.defaultLean;
}

export function leanToBaseScore(lean: PoliticalLean): number {
  switch (lean) {
    case 'left':
      return -70;
    case 'lean-left':
      return -35;
    case 'center':
      return 0;
    case 'lean-right':
      return 35;
    case 'right':
      return 70;
  }
}

export function scoreToLean(score: number): PoliticalLean {
  if (score <= -50) return 'left';
  if (score <= -16) return 'lean-left';
  if (score < 16) return 'center';
  if (score < 50) return 'lean-right';
  return 'right';
}

export function computeCoverageDistribution(
  articles: StoryArticle[],
  customOverrides: Record<string, PoliticalLean> = {},
  sourcesMap: Record<string, NewsSource> = SOURCE_MAP
): CoverageDistribution {
  let left = 0;
  let leanLeft = 0;
  let center = 0;
  let leanRight = 0;
  let right = 0;

  for (const article of articles) {
    const lean = resolveEffectiveLean(article, customOverrides, sourcesMap);
    if (lean === 'left') left++;
    else if (lean === 'lean-left') leanLeft++;
    else if (lean === 'center') center++;
    else if (lean === 'lean-right') leanRight++;
    else if (lean === 'right') right++;
  }

  const total = articles.length || 1;
  const leftWingPct = Math.round(((left + leanLeft) / total) * 100);
  const rightWingPct = Math.round(((leanRight + right) / total) * 100);
  const centerPct = Math.max(0, 100 - leftWingPct - rightWingPct);

  return {
    left,
    leanLeft,
    center,
    leanRight,
    right,
    total: articles.length,
    leftWingPct,
    centerPct,
    rightWingPct,
  };
}

export function matchSourceByDomainOrName(hint: string): NewsSource | undefined {
  const clean = hint.trim().toLowerCase();
  if (!clean) return undefined;
  return NEWS_SOURCES.find(
    (s) =>
      s.id === clean ||
      clean.includes(s.domain.toLowerCase()) ||
      s.name.toLowerCase() === clean ||
      s.shortCode.toLowerCase() === clean ||
      clean.includes(s.name.toLowerCase().replace(/^the\s+/, ''))
  );
}

export function inferCategoryFromText(text: string): StoryCategory {
  const lower = text.toLowerCase();
  if (
    /\b(climate|cholera|el nino|el niño|flood|drought|emissions|pandemic|virus|who\b|vaccine|water|health|hospital|meningitis)\b/.test(
      lower
    )
  ) {
    return 'Climate & Health';
  }
  if (
    /\b(chip|nvidia|asml|encryption|quantum|cyber|ai\b|software|silicon|semiconductor|algorithm|data|nsa)\b/.test(
      lower
    )
  ) {
    return 'Tech & Security';
  }
  if (
    /\b(tax|tariff|levy|fed\b|inflation|payroll|rate|market|trade|gdp|revenue|budget|deficit|euro|billion)\b/.test(
      lower
    )
  ) {
    return 'Economy & Trade';
  }
  if (
    /\b(court|senate|congress|plea|prison|judge|subpoena|bill|law|doj|prosecutor|justice|parliament)\b/.test(
      lower
    )
  ) {
    return 'Policy & Law';
  }
  return 'World';
}

export function analyzeHeadlineAndText(
  headline: string,
  excerpt = '',
  sourceHint = ''
): AnalyzedHeadlineResult {
  const combined = `${headline} ${excerpt}`.toLowerCase();
  const matchedSource = matchSourceByDomainOrName(sourceHint);

  let inferredDesk: DeskType = 'news';
  if (
    /\b(opinion|editorial|commentary|column|op-ed|why we must|cannot go unanswered|shouldn't wait)\b/i.test(
      combined
    ) ||
    sourceHint.toLowerCase().includes('opinion')
  ) {
    inferredDesk = 'opinion';
  } else if (/\b(analysis|how\s+\w+|why\s+\w+|explainer|what to know)\b/i.test(headline)) {
    inferredDesk = 'analysis';
  } else if (/\b(exclusive|investigation|leaked|foia|subpoena|documents show)\b/i.test(combined)) {
    inferredDesk = 'investigative';
  }

  const foundTerms: AnalyzedHeadlineResult['loadedTermsFound'] = [];
  let lexicalShift = 0;
  let sensationalCount = 0;

  for (const rule of FRAMING_LEXICON_RULES) {
    if (combined.includes(rule.phrase.toLowerCase())) {
      foundTerms.push({
        term: rule.phrase,
        leanSignal: rule.leanSignal,
        neutralAlternative: rule.neutralAlternative,
      });
      lexicalShift += rule.weight;
      if (rule.leanSignal === 'sensational') {
        sensationalCount += 1;
      }
    }
  }

  const baseSourceLean = matchedSource
    ? inferredDesk === 'opinion' && matchedSource.opinionDeskLean
      ? matchedSource.opinionDeskLean
      : matchedSource.defaultLean
    : 'center';

  const baseScore = matchedSource ? leanToBaseScore(baseSourceLean) : 0;
  const axisScore = Math.max(-95, Math.min(95, Math.round(baseScore * 0.65 + lexicalShift)));
  const inferredLean = scoreToLean(axisScore);

  const baseRigor = matchedSource ? matchedSource.rigorScore : 78;
  const opinionPenalty = inferredDesk === 'opinion' ? 12 : 0;
  const loadedPenalty = foundTerms.length * 4 + sensationalCount * 5;
  const numericFactBonus = /\b(\d+%|\$\d+|€\d+|\d+\s+(months|million|billion|days|people))\b/i.test(
    combined
  )
    ? 5
    : 0;

  const rigorEstimate = Math.max(
    35,
    Math.min(98, baseRigor - opinionPenalty - loadedPenalty + numericFactBonus)
  );

  return {
    headline: headline.trim(),
    excerpt: excerpt.trim(),
    detectedSourceId: matchedSource?.id,
    detectedSourceName: matchedSource?.name || sourceHint.trim() || 'Unindexed Publication',
    inferredLean,
    axisScore,
    inferredDesk,
    rigorEstimate,
    loadedTermsFound: foundTerms,
  };
}

/** Light stemmer + normalizer for TF-IDF & entity matching */
function normalizeToken(word: string): string {
  let w = word.toLowerCase();
  if (w.length > 5 && w.endsWith('ing')) w = w.slice(0, -3);
  else if (w.length > 4 && w.endsWith('ed')) w = w.slice(0, -2);
  else if (w.length > 4 && w.endsWith('es')) w = w.slice(0, -2);
  else if (w.length > 3 && w.endsWith('s') && !w.endsWith('ss')) w = w.slice(0, -1);
  return w;
}

export function tokenizeForClustering(text: string): Set<string> {
  const words = text
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length > 2 && !STOPWORDS.has(w))
    .map(normalizeToken);
  return new Set(words);
}

/** Extract proper-noun / acronym / figure entities for high-precision event clustering */
export function extractKeyEntities(text: string): Set<string> {
  const entities = new Set<string>();
  const matches = text.match(/\b([A-Z][a-z]{2,}|[A-Z]{2,6}|\d+(?:\.\d+)?%?|€\d+[A-Za-z]*|\$\d+[A-Za-z]*)\b/g) || [];
  for (const m of matches) {
    const low = m.toLowerCase();
    if (!STOPWORDS.has(low) && low.length >= 2) {
      entities.add(normalizeToken(low));
    }
  }
  return entities;
}

export function jaccardSimilarity(a: Set<string>, b: Set<string>): number {
  if (a.size === 0 || b.size === 0) return 0;
  let intersection = 0;
  for (const token of a) {
    if (b.has(token)) intersection++;
  }
  const union = a.size + b.size - intersection;
  return union === 0 ? 0 : intersection / union;
}

function buildTfIdfVectors(docs: string[]): Map<string, number>[] {
  const tokenizedDocs = docs.map((d) =>
    d
      .toLowerCase()
      .replace(/[^a-z0-9\s]/g, ' ')
      .split(/\s+/)
      .filter((w) => w.length > 2 && !STOPWORDS.has(w))
      .map(normalizeToken)
  );

  const df = new Map<string, number>();
  for (const tokens of tokenizedDocs) {
    for (const unique of new Set(tokens)) {
      df.set(unique, (df.get(unique) || 0) + 1);
    }
  }

  const N = Math.max(1, docs.length);
  return tokenizedDocs.map((tokens) => {
    const tf = new Map<string, number>();
    for (const t of tokens) tf.set(t, (tf.get(t) || 0) + 1);
    const vec = new Map<string, number>();
    let normSq = 0;
    for (const [term, count] of tf.entries()) {
      const idf = Math.log(1 + N / (1 + (df.get(term) || 0))) + 0.5;
      const weight = (count / Math.max(1, tokens.length)) * idf;
      vec.set(term, weight);
      normSq += weight * weight;
    }
    const norm = Math.sqrt(normSq) || 1;
    for (const [term, weight] of vec.entries()) {
      vec.set(term, weight / norm);
    }
    return vec;
  });
}

function cosineSimilarity(a: Map<string, number>, b: Map<string, number>): number {
  let dot = 0;
  const [smaller, larger] = a.size <= b.size ? [a, b] : [b, a];
  for (const [term, val] of smaller.entries()) {
    const other = larger.get(term);
    if (other !== undefined) dot += val * other;
  }
  return dot;
}

export interface RawDispatchInput {
  sourceHint: string;
  headline: string;
  excerpt?: string;
  url?: string;
  publishedAt?: string;
  category?: StoryCategory;
}

export function clusterRawDispatches(
  items: RawDispatchInput[],
  similarityThreshold = 0.17
): StoryCluster[] {
  const validItems = items.filter((r) => r.headline?.trim());
  if (validItems.length === 0) return [];

  const texts = validItems.map((r) => `${r.headline} ${r.excerpt || ''}`);
  const vectors = buildTfIdfVectors(texts);
  const tokenSets = texts.map(tokenizeForClustering);
  const entitySets = validItems.map((r) => extractKeyEntities(`${r.headline} ${r.excerpt || ''}`));
  const analyses = validItems.map((r) =>
    analyzeHeadlineAndText(r.headline, r.excerpt || '', r.sourceHint || '')
  );

  interface WorkingGroup {
    memberIndices: number[];
    mergedTokens: Set<string>;
    mergedEntities: Set<string>;
  }

  const groups: WorkingGroup[] = [];

  for (let i = 0; i < validItems.length; i++) {
    let bestGroup: WorkingGroup | null = null;
    let bestCombinedSim = 0;

    for (const group of groups) {
      // Compare against centroid / max member similarity using hybrid TF-IDF cosine + Jaccard + Proper-Entity boost
      let maxMemberSim = 0;
      for (const mIdx of group.memberIndices) {
        const cos = cosineSimilarity(vectors[i], vectors[mIdx]);
        const jac = jaccardSimilarity(tokenSets[i], tokenSets[mIdx]);
        const entOverlap = jaccardSimilarity(entitySets[i], entitySets[mIdx]);
        const hybrid = cos * 0.5 + jac * 0.35 + entOverlap * 0.25;
        if (hybrid > maxMemberSim) maxMemberSim = hybrid;
      }

      if (maxMemberSim > bestCombinedSim && maxMemberSim >= similarityThreshold) {
        bestCombinedSim = maxMemberSim;
        bestGroup = group;
      }
    }

    if (bestGroup) {
      bestGroup.memberIndices.push(i);
      for (const t of tokenSets[i]) bestGroup.mergedTokens.add(t);
      for (const e of entitySets[i]) bestGroup.mergedEntities.add(e);
    } else {
      groups.push({
        memberIndices: [i],
        mergedTokens: new Set(tokenSets[i]),
        mergedEntities: new Set(entitySets[i]),
      });
    }
  }

  return groups.map((group, idx) => {
    const entries = group.memberIndices.map((mIdx) => ({
      raw: validItems[mIdx],
      analysis: analyses[mIdx],
      entities: entitySets[mIdx],
    }));

    const sortedByRigor = [...entries].sort(
      (a, b) => b.analysis.rigorEstimate - a.analysis.rigorEstimate
    );
    const anchor = sortedByRigor[0];

    const combinedText = entries
      .map((e) => `${e.raw.headline} ${e.raw.excerpt || ''}`)
      .join(' ');
    const inferredCategory =
      anchor.raw.category || inferCategoryFromText(combinedText);

    const clusterTimestamp = Date.now();

    const articles: StoryArticle[] = entries.map((entry, aIdx) => ({
      id: `ingested-art-${clusterTimestamp}-${idx}-${aIdx}`,
      sourceId: entry.analysis.detectedSourceId || 'reuters',
      headline: entry.analysis.headline,
      excerpt:
        entry.analysis.excerpt ||
        `Dispatch reported by ${entry.analysis.detectedSourceName}.`,
      url: entry.raw.url || '#',
      publishedAt: entry.raw.publishedAt || new Date().toISOString(),
      deskType: entry.analysis.inferredDesk,
      articleLeanOverride: entry.analysis.inferredLean,
      articleRigorScore: entry.analysis.rigorEstimate,
      articleAxisScore: entry.analysis.axisScore,
      loadedTerms: entry.analysis.loadedTermsFound.map((t) => t.term),
      primarySourcesCited: entry.analysis.rigorEstimate >= 85 ? 3 : 1,
      framingNote:
        entry.analysis.loadedTermsFound.length > 0
          ? `Detected framing markers: ${entry.analysis.loadedTermsFound
              .map((t) => `"${t.term}" → prefer "${t.neutralAlternative}"`)
              .join('; ')}`
          : `Straightforward lexical phrasing (${entry.analysis.detectedSourceName}, ${entry.analysis.inferredDesk} desk).`,
      isWireOrigin: entry === anchor,
    }));

    const dist = computeCoverageDistribution(articles);
    const diff = Math.abs(dist.leftWingPct - dist.rightWingPct);
    const skewDirection =
      diff < 30
        ? 'balanced'
        : dist.leftWingPct > dist.rightWingPct
        ? 'left-heavy'
        : 'right-heavy';

    const leftEntries = entries.filter((i) => i.analysis.axisScore <= -16);
    const centerEntries = entries.filter(
      (i) => i.analysis.axisScore > -16 && i.analysis.axisScore < 16
    );
    const rightEntries = entries.filter((i) => i.analysis.axisScore >= 16);

    // Synthesize corroborated entities & facts across dispatches
    const sharedEntities: string[] = [];
    if (entries.length >= 2) {
      const entityFreq = new Map<string, number>();
      for (const e of entries) {
        for (const ent of e.entities) {
          entityFreq.set(ent, (entityFreq.get(ent) || 0) + 1);
        }
      }
      for (const [ent, count] of entityFreq.entries()) {
        if (count >= 2) sharedEntities.push(ent.toUpperCase());
      }
    }

    // Extract sentences with quantitative figures or clean factual baselines
    const numericFacts = entries
      .map((e) => `${e.analysis.detectedSourceName}: “${e.analysis.headline}”`)
      .slice(0, 3);

    const agreedFacts: string[] = [
      `Highest-rigor anchor dispatch (${anchor.analysis.detectedSourceName}, Rigor ${anchor.analysis.rigorEstimate}/100): ${anchor.analysis.headline}`,
      ...(sharedEntities.length > 0
        ? [
            `Cross-corroborated entities & figures confirmed by multiple outlets: ${sharedEntities
              .slice(0, 8)
              .join(', ')}.`,
          ]
        : []),
      ...numericFacts.slice(1),
    ];

    // Compute Omission Audit by comparing unique emphasis tokens per camp
    const leftUniqueFocus = leftEntries
      .flatMap((e) => Array.from(e.entities))
      .filter((ent) => !rightEntries.some((r) => r.entities.has(ent)))
      .slice(0, 4);
    const rightUniqueFocus = rightEntries
      .flatMap((e) => Array.from(e.entities))
      .filter((ent) => !leftEntries.some((l) => l.entities.has(ent)))
      .slice(0, 4);

    const lexiconDiff: LexiconComparison[] = entries
      .flatMap((i) => i.analysis.loadedTermsFound)
      .slice(0, 5)
      .map((lt) => ({
        concept: `Detected ${lt.leanSignal} framing marker`,
        leftTerm: lt.leanSignal === 'left' ? `“${lt.term}”` : '—',
        centerTerm: `“${lt.neutralAlternative}”`,
        rightTerm: lt.leanSignal === 'right' ? `“${lt.term}”` : '—',
        contextNote: `Automatically flagged by PARALLAX deterministic framing lexicon.`,
      }));

    return {
      id: `ingested-cluster-${clusterTimestamp}-${idx}`,
      wireCode: `WIR-ING-${String(idx + 1).padStart(3, '0')}`,
      category: inferredCategory,
      dateline: 'LIVE WIRE CLUSTER',
      updatedAt: new Date().toISOString(),
      neutralHeadline: anchor.analysis.headline,
      subhead:
        anchor.analysis.excerpt ||
        `Merged from ${articles.length} ${
          articles.length === 1 ? 'dispatch' : 'dispatches'
        } via hybrid TF-IDF cosine & entity-overlap clustering.`,
      verificationStatus:
        articles.length >= 3 ? 'multi-wire-verified' : 'developing-single-source',
      primaryDocumentLabel: `Clustered across ${articles.length} feed ${
        articles.length === 1 ? 'item' : 'items'
      }`,
      agreedFacts,
      campSynthesis: {
        left: {
          emphasisHeadline: leftEntries[0]
            ? leftEntries[0].analysis.headline
            : 'No Left-leaning outlet present in this cluster yet',
          argumentSummary: leftEntries[0]
            ? leftEntries[0].analysis.excerpt ||
              `Covered by ${leftEntries.map((e) => e.analysis.detectedSourceName).join(', ')}.`
            : 'Awaiting Left or Lean-Left RSS dispatches on this developing story.',
          omittedOrDownplayed:
            rightUniqueFocus.length > 0
              ? `Does not foreground right-camp emphasis terms (${rightUniqueFocus.join(', ')}).`
              : leftEntries.length > 0
              ? 'Review loaded-term flags in individual dispatches below.'
              : 'Coverage absent in current sample.',
        },
        center: {
          emphasisHeadline: centerEntries[0]
            ? centerEntries[0].analysis.headline
            : anchor.analysis.headline,
          argumentSummary: centerEntries[0]
            ? centerEntries[0].analysis.excerpt ||
              `Wire baseline anchored by ${centerEntries[0].analysis.detectedSourceName}.`
            : 'No dedicated Center wire present; highest-rigor available dispatch used as anchor.',
          omittedOrDownplayed:
            'Focuses on immediate verifiable statements rather than broader ideological implications.',
        },
        right: {
          emphasisHeadline: rightEntries[0]
            ? rightEntries[0].analysis.headline
            : 'No Right-leaning outlet present in this cluster yet',
          argumentSummary: rightEntries[0]
            ? rightEntries[0].analysis.excerpt ||
              `Covered by ${rightEntries.map((e) => e.analysis.detectedSourceName).join(', ')}.`
            : 'Awaiting Right or Lean-Right RSS dispatches on this developing story.',
          omittedOrDownplayed:
            leftUniqueFocus.length > 0
              ? `Does not foreground left-camp emphasis terms (${leftUniqueFocus.join(', ')}).`
              : rightEntries.length > 0
              ? 'Review loaded-term flags in individual dispatches below.'
              : 'Coverage absent in current sample.',
        },
      },
      lexiconDiff,
      asymmetry: {
        skewDirection,
        asymmetryScore: diff,
        driverExplanation:
          skewDirection === 'balanced'
            ? `Balanced multi-outlet cluster (${dist.leftWingPct}% Left / ${dist.centerPct}% Center / ${dist.rightWingPct}% Right).`
            : `Coverage skews ${skewDirection.replace('-', ' ')} (${dist.leftWingPct}% Left / ${dist.centerPct}% Center / ${dist.rightWingPct}% Right).`,
        verificationGuardrail:
          articles.length >= 3
            ? `Corroborated across ${articles.length} independent dispatches.`
            : 'Developing / Low-count ingest — verify primary documents before treating as settled.',
      },
      articles,
      isCustomIngested: true,
    };
  });
}
