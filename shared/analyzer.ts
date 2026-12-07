import {
  AnalyzedHeadlineResult,
  CoverageDistribution,
  DeskType,
  NewsSource,
  PoliticalLean,
  StoryArticle,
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
  { phrase: 'fair-share', leanSignal: 'left', weight: -18, neutralAlternative: 'statutory revenue' },
  { phrase: 'big tech lobbying blitz', leanSignal: 'left', weight: -20, neutralAlternative: 'industry association campaign' },
  { phrase: 'platform monopolies', leanSignal: 'left', weight: -22, neutralAlternative: 'large digital platforms' },
  { phrase: 'silicon valley giants', leanSignal: 'left', weight: -12, neutralAlternative: 'major US technology firms' },
  { phrase: 'so-called ceasefire', leanSignal: 'left', weight: -24, neutralAlternative: 'contested truce framework' },
  { phrase: 'climate breakdown', leanSignal: 'left', weight: -20, neutralAlternative: 'accelerated climate warming' },
  { phrase: 'rich countries', leanSignal: 'left', weight: -14, neutralAlternative: 'high-income donor nations' },
  { phrase: 'boardroom rubber-stamping', leanSignal: 'left', weight: -20, neutralAlternative: 'board governance oversight' },
  { phrase: 'retribution cases', leanSignal: 'left', weight: -18, neutralAlternative: 'contested federal prosecutions' },
  { phrase: 'austerity', leanSignal: 'left', weight: -15, neutralAlternative: 'spending reductions' },
  { phrase: 'oligarch', leanSignal: 'left', weight: -22, neutralAlternative: 'wealthy industrialist / billionaire' },
  { phrase: 'price gouging', leanSignal: 'left', weight: -20, neutralAlternative: 'margin expansion / price increases' },
  { phrase: 'undocumented', leanSignal: 'left', weight: -10, neutralAlternative: 'unauthorized migrant' },

  // Right-coded framing markers
  { phrase: 'tech shakedown', leanSignal: 'right', weight: 28, neutralAlternative: 'digital services levy' },
  { phrase: 'revenue grab', leanSignal: 'right', weight: 22, neutralAlternative: 'tax proposal' },
  { phrase: 'raid on', leanSignal: 'right', weight: 20, neutralAlternative: 'tax assessment on' },
  { phrase: 'punitive', leanSignal: 'right', weight: 16, neutralAlternative: 'strict / gross-revenue' },
  { phrase: 'smuggling pipeline', leanSignal: 'right', weight: 20, neutralAlternative: 'diversion channel' },
  { phrase: 'terror chief', leanSignal: 'right', weight: 20, neutralAlternative: 'militant commander' },
  { phrase: 'takes out', leanSignal: 'right', weight: 14, neutralAlternative: 'kills in strike' },
  { phrase: 'illegal alien', leanSignal: 'right', weight: 22, neutralAlternative: 'unauthorized migrant' },
  { phrase: 'woke', leanSignal: 'right', weight: 28, neutralAlternative: 'progressive social policy' },
  { phrase: 'bureaucrats', leanSignal: 'right', weight: 18, neutralAlternative: 'civil servants / regulators' },
  { phrase: 'big government', leanSignal: 'right', weight: 22, neutralAlternative: 'federal regulatory expansion' },
  { phrase: 'cannot go unanswered', leanSignal: 'right', weight: 24, neutralAlternative: 'prompts deterrence debate' },
  { phrase: 'emboldening', leanSignal: 'right', weight: 15, neutralAlternative: 'reducing deterrence against' },
  { phrase: 'fierce cable-news critic', leanSignal: 'right', weight: 16, neutralAlternative: 'public administration critic' },

  // Sensational / rigor-lowering markers
  { phrase: 'slams', leanSignal: 'sensational', weight: 0, neutralAlternative: 'criticizes' },
  { phrase: 'blasts', leanSignal: 'sensational', weight: 0, neutralAlternative: 'rebuts / objects to' },
  { phrase: 'destroys', leanSignal: 'sensational', weight: 0, neutralAlternative: 'challenges' },
  { phrase: 'bombshell', leanSignal: 'sensational', weight: 0, neutralAlternative: 'newly disclosed' },
  { phrase: 'massive', leanSignal: 'sensational', weight: 0, neutralAlternative: 'large-scale' },
  { phrase: 'panic', leanSignal: 'sensational', weight: 0, neutralAlternative: 'acute concern' },
];

const STOPWORDS = new Set([
  'the', 'and', 'for', 'that', 'with', 'from', 'this', 'after', 'over', 'into',
  'amid', 'says', 'said', 'will', 'have', 'more', 'than', 'near', 'ahead', 'new',
  'its', 'are', 'was', 'were', 'has', 'had', 'not', 'but', 'their', 'they', 'out',
  'about', 'who', 'what', 'when', 'where', 'why', 'how', 'could', 'would', 'should',
  'while', 'under', 'against', 'between', 'first', 'week', 'year', 'years', 'report',
  'reports', 'news', 'warn', 'warns', 'move', 'moves', 'push', 'set', 'sets',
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
      clean.includes(s.domain.toLowerCase()) ||
      s.name.toLowerCase() === clean ||
      s.shortCode.toLowerCase() === clean ||
      clean.includes(s.name.toLowerCase().replace(/^the\s+/, ''))
  );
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
    /\b(opinion|editorial|commentary|column|why we must|cannot go unanswered|shouldn't wait)\b/i.test(
      combined
    )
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
  const numericFactBonus = /\b(\d+%|\$\d+|€\d+|\d+\s+(months|million|billion))\b/i.test(combined)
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

export function tokenizeForClustering(text: string): Set<string> {
  const words = text
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length > 2 && !STOPWORDS.has(w));
  return new Set(words);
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

export interface RawDispatchInput {
  sourceHint: string;
  headline: string;
  excerpt?: string;
  url?: string;
  publishedAt?: string;
}

export function clusterRawDispatches(
  items: RawDispatchInput[],
  similarityThreshold = 0.16
): StoryCluster[] {
  interface WorkingGroup {
    tokens: Set<string>;
    items: Array<{ raw: RawDispatchInput; analysis: AnalyzedHeadlineResult }>;
  }

  const groups: WorkingGroup[] = [];

  for (const raw of items) {
    if (!raw.headline?.trim()) continue;
    const analysis = analyzeHeadlineAndText(raw.headline, raw.excerpt || '', raw.sourceHint || '');
    const itemTokens = tokenizeForClustering(`${raw.headline} ${raw.excerpt || ''}`);

    let bestGroup: WorkingGroup | null = null;
    let bestScore = 0;

    for (const group of groups) {
      const sim = jaccardSimilarity(itemTokens, group.tokens);
      if (sim > bestScore && sim >= similarityThreshold) {
        bestScore = sim;
        bestGroup = group;
      }
    }

    if (bestGroup) {
      bestGroup.items.push({ raw, analysis });
      for (const t of itemTokens) bestGroup.tokens.add(t);
    } else {
      groups.push({
        tokens: new Set(itemTokens),
        items: [{ raw, analysis }],
      });
    }
  }

  return groups.map((group, idx) => {
    const sortedByRigor = [...group.items].sort(
      (a, b) => b.analysis.rigorEstimate - a.analysis.rigorEstimate
    );
    const anchor = sortedByRigor[0];

    const articles: StoryArticle[] = group.items.map((entry, aIdx) => ({
      id: `custom-${Date.now()}-${idx}-${aIdx}`,
      sourceId: entry.analysis.detectedSourceId || 'reuters',
      headline: entry.analysis.headline,
      excerpt:
        entry.analysis.excerpt ||
        `Analyzed dispatch from ${entry.analysis.detectedSourceName}.`,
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
              .map((t) => `"${t.term}" → prefer ${t.neutralAlternative}`)
              .join('; ')}`
          : `Low lexical spin detected (${entry.analysis.detectedSourceName}).`,
      isWireOrigin: aIdx === 0,
    }));

    const dist = computeCoverageDistribution(articles);
    const diff = Math.abs(dist.leftWingPct - dist.rightWingPct);
    const skewDirection =
      diff < 30
        ? 'balanced'
        : dist.leftWingPct > dist.rightWingPct
        ? 'left-heavy'
        : 'right-heavy';

    const leftArticle = group.items.find((i) => i.analysis.axisScore <= -16);
    const centerArticle = group.items.find(
      (i) => i.analysis.axisScore > -16 && i.analysis.axisScore < 16
    );
    const rightArticle = group.items.find((i) => i.analysis.axisScore >= 16);

    return {
      id: `ingested-cluster-${Date.now()}-${idx}`,
      wireCode: `ING-CUS-${String(idx + 1).padStart(3, '0')}`,
      category: 'Policy & Law',
      dateline: 'WIRE INGEST',
      updatedAt: new Date().toISOString(),
      neutralHeadline: anchor.analysis.headline,
      subhead: `Clustered automatically from ${articles.length} ingested ${
        articles.length === 1 ? 'dispatch' : 'dispatches'
      } via Jaccard token similarity and lexical framing audit.`,
      verificationStatus:
        articles.length >= 3 ? 'multi-wire-verified' : 'developing-single-source',
      primaryDocumentLabel: 'Live Wire / User-Supplied RSS & Dispatch Batch',
      agreedFacts: [
        `Event cluster synthesized across ${articles.length} source ${
          articles.length === 1 ? 'report' : 'reports'
        } sharing core entity tokens: ${Array.from(group.tokens).slice(0, 7).join(', ')}.`,
        `Highest-rigor baseline headline selected from ${anchor.analysis.detectedSourceName} (Rigor ${anchor.analysis.rigorEstimate}/100).`,
      ],
      campSynthesis: {
        left: {
          emphasisHeadline: leftArticle
            ? leftArticle.analysis.headline
            : 'No Left-leaning outlet present in this ingested batch',
          argumentSummary: leftArticle
            ? `Represented by ${leftArticle.analysis.detectedSourceName} (axis ${leftArticle.analysis.axisScore}).`
            : 'Add a Left or Lean-Left RSS item to compare progressive framing on this event.',
          omittedOrDownplayed: leftArticle
            ? 'Inspect loaded-term markers in source breakdown below.'
            : 'Coverage absent in current custom sample.',
        },
        center: {
          emphasisHeadline: centerArticle
            ? centerArticle.analysis.headline
            : 'No Center wire present in this ingested batch',
          argumentSummary: centerArticle
            ? `Represented by ${centerArticle.analysis.detectedSourceName} with minimal loaded vocabulary.`
            : 'Add a wire service (Reuters, AP, FT) to anchor neutral baseline wording.',
          omittedOrDownplayed: 'Procedural wire baseline.',
        },
        right: {
          emphasisHeadline: rightArticle
            ? rightArticle.analysis.headline
            : 'No Right-leaning outlet present in this ingested batch',
          argumentSummary: rightArticle
            ? `Represented by ${rightArticle.analysis.detectedSourceName} (axis +${rightArticle.analysis.axisScore}).`
            : 'Add a Right or Lean-Right RSS item to compare conservative framing on this event.',
          omittedOrDownplayed: rightArticle
            ? 'Inspect loaded-term markers in source breakdown below.'
            : 'Coverage absent in current custom sample.',
        },
      },
      lexiconDiff: group.items
        .flatMap((i) => i.analysis.loadedTermsFound)
        .slice(0, 4)
        .map((lt) => ({
          concept: `Contested phrase (${lt.leanSignal})`,
          leftTerm: lt.leanSignal === 'left' ? `"${lt.term}"` : '—',
          centerTerm: `"${lt.neutralAlternative}"`,
          rightTerm: lt.leanSignal === 'right' ? `"${lt.term}"` : '—',
          contextNote: `Flagged by deterministic lexical framing rule.`,
        })),
      asymmetry: {
        skewDirection,
        asymmetryScore: diff,
        driverExplanation:
          skewDirection === 'balanced'
            ? 'Ingested batch spans multiple ideological positions.'
            : `Ingested sample skews ${skewDirection.replace('-', ' ')} (${dist.leftWingPct}% Left / ${dist.centerPct}% Center / ${dist.rightWingPct}% Right).`,
        verificationGuardrail:
          articles.length >= 3
            ? 'Corroborated across 3+ ingested dispatches.'
            : 'Single/low-count custom ingest — verify primary filings independently.',
      },
      articles,
      isCustomIngested: true,
    };
  });
}
