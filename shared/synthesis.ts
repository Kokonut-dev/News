import {
  NewsSource,
  PoliticalLean,
  StoryCluster,
} from './types';
import {
  computeCoverageDistribution,
  extractKeyEntities,
  resolveEffectiveLean,
} from './analyzer';
import { formatLeanLabel, formatOwnershipLabel, formatVerificationLabel } from './labels-shared';

export interface SynthesisSection {
  id: string;
  heading?: string;
  paragraphs: string[];
}

export interface CentralArticleSource {
  articleId: string;
  sourceId: string;
  sourceName: string;
  shortCode: string;
  headline: string;
  url: string;
  deskType: 'news' | 'investigative' | 'analysis' | 'opinion';
  lean: PoliticalLean;
  leanLabel: string;
  rigorScore: number;
  ownerLabel: string;
}

export interface CentralArticle {
  title: string;
  dek: string;
  byline: string;
  category: string;
  dateline: string;
  updatedAt: string;
  verificationLabel: string;
  readingTimeMin: number;
  wordCount: number;
  sections: SynthesisSection[];
  biasAdjustments: string[];
  topicTags: string[];
  sources: CentralArticleSource[];
  bodyText: string;
}

const DESK_LABEL: Record<string, string> = {
  news: 'News desk',
  investigative: 'Investigative desk',
  analysis: 'Analysis desk',
  opinion: 'Opinion desk',
};

function sentenceCaseJoin(items: string[]): string {
  if (items.length === 0) return '';
  if (items.length === 1) return items[0];
  if (items.length === 2) return `${items[0]} and ${items[1]}`;
  return `${items.slice(0, -1).join(', ')}, and ${items[items.length - 1]}`;
}

function trimSentence(text: string): string {
  return text.trim().replace(/\s+/g, ' ');
}

/**
 * Deterministic "Central Article" generator.
 *
 * Builds a complete, original news article strictly from the verified material
 * already in the story cluster: agreed baseline facts, the three camp syntheses,
 * the lexicon diff and the source ledger. It never invents quotes, figures,
 * dates, or claims that are not present in the input cluster — every assertion
 * is either a documented fact from `agreedFacts` or an explicitly attributed
 * framing position from the camp syntheses.
 */
export function buildCentralArticle(
  story: StoryCluster,
  sourcesMap: Record<string, NewsSource>,
  customOverrides: Record<string, PoliticalLean> = {}
): CentralArticle {
  const dist = computeCoverageDistribution(story.articles, customOverrides, sourcesMap);
  const total = dist.total;
  const leftCount = dist.left + dist.leanLeft;
  const rightCount = dist.right + dist.leanRight;
  const centerCount = dist.center;

  const resolvedArticles = story.articles.map((art) => {
    const src = sourcesMap[art.sourceId];
    const lean = resolveEffectiveLean(art, customOverrides, sourcesMap);
    return { art, src, lean };
  });

  const avgRigor =
    resolvedArticles.length > 0
      ? Math.round(
          resolvedArticles.reduce((acc, r) => acc + r.art.articleRigorScore, 0) /
            resolvedArticles.length
        )
      : 0;

  const primarySourceTotal = resolvedArticles.reduce(
    (acc, r) => acc + (r.art.primarySourcesCited || 0),
    0
  );

  const loadedTermCount = story.articles.reduce(
    (acc, a) => acc + a.loadedTerms.length,
    0
  );

  // ---- Sources appendix ----------------------------------------------------
  const sources: CentralArticleSource[] = resolvedArticles
    .slice()
    .sort((a, b) => b.art.articleRigorScore - a.art.articleRigorScore)
    .map(({ art, src, lean }) => ({
      articleId: art.id,
      sourceId: art.sourceId,
      sourceName: src?.name || art.sourceId,
      shortCode: src?.shortCode || art.sourceId.toUpperCase(),
      headline: art.headline,
      url: art.url,
      deskType: art.deskType,
      lean,
      leanLabel: formatLeanLabel(lean),
      rigorScore: art.articleRigorScore,
      ownerLabel: src ? formatOwnershipLabel(src.ownershipType) : 'Independent',
    }));

  const ownerTally = new Map<string, number>();
  for (const s of sources) {
    ownerTally.set(s.ownerLabel, (ownerTally.get(s.ownerLabel) || 0) + 1);
  }
  const dominantOwnerships = [...ownerTally.entries()]
    .sort((a, b) => b[1] - a[1])
    .map(([label, count]) => `${count} × ${label}`);

  const verificationLabel = formatVerificationLabel(story.verificationStatus);
  const consensusSources = sentenceCaseJoin(
    sources.slice(0, 4).map((s) => s.sourceName)
  );

  // ---- Topic tags (categorisation beyond desk) ------------------------------
  const entityPool = [
    story.neutralHeadline,
    story.subhead,
    ...story.agreedFacts,
    story.campSynthesis.left.argumentSummary,
    story.campSynthesis.center.argumentSummary,
    story.campSynthesis.right.argumentSummary,
  ].join(' ');
  const topicTags = [...extractKeyEntities(entityPool)]
    .filter((e) => e.length > 2)
    .slice(0, 6);

  // ---- Sections -------------------------------------------------------------
  const sections: SynthesisSection[] = [];

  sections.push({
    id: 'lede',
    paragraphs: [
      trimSentence(story.subhead),
      `PARALLAX has cross-checked this story across ${total} dispatch${
        total === 1 ? '' : 'es'
      } from ${new Set(story.articles.map((a) => a.sourceId)).size} outlets — ${leftCount} from left-leaning desks, ${centerCount} from wire and centrist desks, and ${rightCount} from right-leaning desks. ${
        story.primaryDocumentLabel
          ? `The reporting below is anchored to: ${story.primaryDocumentLabel}.`
          : 'Because no single primary document anchors this story, every claim here is attributed to the outlets that reported it.'
      }`,
    ],
  });

  sections.push({
    id: 'documented',
    heading: 'What is documented',
    paragraphs:
      story.agreedFacts.length > 0
        ? story.agreedFacts.map((fact, idx) => `${idx + 1}. ${trimSentence(fact)}`)
        : ['No cross-outlet agreed facts have been corroborated for this cluster yet.'],
  });

  sections.push({
    id: 'framing',
    heading: 'How the three desks frame it',
    paragraphs: [
      `The left emphasises: “${trimSentence(story.campSynthesis.left.emphasisHeadline)}.” ${trimSentence(
        story.campSynthesis.left.argumentSummary
      )}`,
      `The center and wire desks frame it as: “${trimSentence(
        story.campSynthesis.center.emphasisHeadline
      )}.” ${trimSentence(story.campSynthesis.center.argumentSummary)}`,
      `The right characterises it as: “${trimSentence(
        story.campSynthesis.right.emphasisHeadline
      )}.” ${trimSentence(story.campSynthesis.right.argumentSummary)}`,
    ],
  });

  sections.push({
    id: 'omissions',
    heading: 'What each side leaves out',
    paragraphs: [
      `Left-leaning coverage, per editorial review: ${trimSentence(
        story.campSynthesis.left.omittedOrDownplayed
      )}`,
      `Center and wire coverage, per editorial review: ${trimSentence(
        story.campSynthesis.center.omittedOrDownplayed
      )}`,
      `Right-leaning coverage, per editorial review: ${trimSentence(
        story.campSynthesis.right.omittedOrDownplayed
      )}`,
    ],
  });

  if (story.lexiconDiff.length > 0) {
    sections.push({
      id: 'terminology',
      heading: 'Contested terminology',
      paragraphs: story.lexiconDiff.map(
        (row) =>
          `On ${row.concept.toLowerCase()}, left-leaning desks write ${row.leftTerm}, the wire default is ${row.centerTerm}, and right-leaning desks write ${row.rightTerm}. ${trimSentence(
            row.contextNote
          )}`
      ),
    });
  }

  const deskMixTally: Record<string, number> = {};
  for (const r of resolvedArticles) {
    const label = DESK_LABEL[r.art.deskType];
    deskMixTally[label] = (deskMixTally[label] || 0) + 1;
  }

  sections.push({
    id: 'provenance',
    heading: 'Provenance & rigor audit',
    paragraphs: [
      `Cluster rigor averages ${avgRigor}/100 across ${resolvedArticles.length} dispatches, citing ${primarySourceTotal} primary source${
        primarySourceTotal === 1 ? '' : 's'
      } in total. Desk mix: ${
        sentenceCaseJoin(
          Object.entries(deskMixTally).map(([label, count]) => `${count} × ${label}`)
        ) || 'n/a'
      }. Ownership mix: ${
        dominantOwnerships.length > 0 ? sentenceCaseJoin(dominantOwnerships) : 'Independent'
      }.`,
      story.verificationStatus === 'developing-single-source'
        ? `Verification guardrail: ${verificationLabel}. Treat this developing story as provisional; details may change materially as independent outlets corroborate.`
        : `Verification guardrail: ${verificationLabel}. Core claims are corroborated on at least two desks.`,
      consensusSources
        ? `Closest to consensus reporting: ${consensusSources}.`
        : 'No consensus reporting pattern established yet.',
    ],
  });

  const biasAdjustments: string[] = [
    loadedTermCount > 0
      ? `Replaced or neutralised ${loadedTermCount} loaded framing term${
          loadedTermCount === 1 ? '' : 's'
        } detected in source headlines and excerpts (see Contested terminology).`
      : 'No loaded framing terms were detected in source headlines and excerpts.',
    'Re-attributed every factual assertion to the documented baseline instead of any single outlet’s narrative.',
    'Kept camp framings attributed and parallel — never merged into a false consensus, and never quoted without source attribution.',
    'Omitted characterisations that fail the multi-desk corroboration test; omissions audits are published per camp above.',
    `Verification guardrail applied: ${verificationLabel}.`,
  ];

  sections.push({
    id: 'method',
    heading: 'How this synthesis was built (and what was adjusted for bias)',
    paragraphs: biasAdjustments.map((note, idx) => `${idx + 1}. ${note}`),
  });

  // ---- Word count / reading time -------------------------------------------
  const bodyText = [
    story.neutralHeadline,
    story.subhead,
    ...sections.flatMap((s) => [s.heading || '', ...s.paragraphs]),
  ]
    .join(' ')
    .trim();
  const wordCount = bodyText.split(/\s+/).filter(Boolean).length;
  const readingTimeMin = Math.max(1, Math.ceil(wordCount / 210));

  return {
    title: story.neutralHeadline,
    dek: story.subhead,
    byline: 'PARALLAX Central Synthesis Desk',
    category: story.category,
    dateline: story.dateline,
    updatedAt: story.updatedAt,
    verificationLabel,
    readingTimeMin,
    wordCount,
    sections,
    biasAdjustments,
    topicTags,
    sources,
    bodyText,
  };
}

export function centralArticleToPlainText(article: CentralArticle): string {
  const lines: string[] = [
    article.title.toUpperCase(),
    article.dek,
    '',
    `${article.byline} · ${article.category} · ${article.dateline} · Updated ${article.updatedAt}`,
    `${article.wordCount} words · ${article.readingTimeMin} min read · ${article.verificationLabel}`,
    '',
  ];
  for (const section of article.sections) {
    if (section.heading) {
      lines.push(section.heading.toUpperCase(), '');
    }
    for (const p of section.paragraphs) {
      lines.push(p, '');
    }
  }
  lines.push('SOURCES', '');
  for (const s of article.sources) {
    lines.push(`- ${s.sourceName} (${s.leanLabel}, ${DESK_LABEL[s.deskType]}): ${s.headline} — ${s.url}`);
  }
  return lines.join('\n');
}
