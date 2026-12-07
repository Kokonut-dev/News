import { StoryCluster } from './types';
import { CentralArticle } from './synthesis';

export interface SynthesisPrompt {
  system: string;
  user: string;
}

/**
 * Builds a strictly-grounded prompt for free LLM synthesis of the central article.
 * The model is instructed to write ONLY from the verified cluster material passed
 * in `user` — agreed facts, camp syntheses, omissions, terminology, and the source
 * appendix. Anything not present there must be omitted; uncertainty must be
 * expressed with attribution, never invented.
 */
export function buildSynthesisPrompt(
  story: StoryCluster,
  article: CentralArticle
): SynthesisPrompt {
  const sourceLines = article.sources
    .map(
      (s, i) =>
        `  [${i + 1}] ${s.sourceName} (${s.leanLabel}, ${s.deskType} desk, rigor ${s.rigorScore}/100): "${s.headline}" — ${s.url}`
    )
    .join('\n');

  const system = [
    'You are a neutral wire-service staff writer at an international news desk.',
    'Write ONE complete, original news article (~650–900 words) in a single neutral voice.',
    'Hard rules, in order of importance:',
    '1. GROUNDING: Every factual claim MUST come from the VERIFIED MATERIAL below. Never invent names, figures, dates, quotes, or events. If the material does not support a detail, omit it.',
    '2. ATTRIBUTION: Attribute camp-specific framings to the side making them ("left-leaning outlets argue...", "conservative coverage counters..."). Never adopt a camp’s framing as your own.',
    '3. CAB: Distinguish corroborated facts (the agreed facts list) from contested interpretation (camp syntheses). Contested claims must be attributed; uncorroborated single-source claims must be flagged as developing.',
    '4. NEUTRAL REGISTER: Replace loaded vocabulary with wire-neutral wording. Keep concrete numbers exactly as given in the material.',
    '5. OMISSIONS: Where camps omit context (per the omission audit), weave in what is missing — do not editorialize beyond the material.',
    '6. Format: headline, a one-sentence dek, then flowing prose with sub-headings ("What is documented", "The debate", "What each side leaves out", "Terminology in dispute"). Do NOT add a Sources section (the UI appends one).',
    `7. If verification status is "${article.verificationLabel}", state plainly near the top how settled the situation is.`,
  ].join('\n');

  const user = [
    `CATEGORY: ${story.category}`,
    `DATELINE: ${story.dateline}`,
    `HEADLINE PROPOSAL (you may tighten it): ${story.neutralHeadline}`,
    `DEK PROPOSAL: ${story.subhead}`,
    `VERIFICATION STATUS: ${article.verificationLabel}`,
    story.primaryDocumentLabel ? `PRIMARY ANCHOR DOCUMENT: ${story.primaryDocumentLabel}` : '',
    '',
    'AGREED BASELINE FACTS (corroborated — safe to state as fact):',
    ...story.agreedFacts.map((f, i) => `  ${i + 1}. ${f}`),
    '',
    'LEFT-LEANING CAMP SYNTHESIS (attribute, do not adopt):',
    `  Emphasis: ${story.campSynthesis.left.emphasisHeadline}`,
    `  Argument: ${story.campSynthesis.left.argumentSummary}`,
    `  Omits/downplays: ${story.campSynthesis.left.omittedOrDownplayed}`,
    '',
    'CENTER / WIRE SYNTHESIS (attribute, do not adopt):',
    `  Emphasis: ${story.campSynthesis.center.emphasisHeadline}`,
    `  Argument: ${story.campSynthesis.center.argumentSummary}`,
    `  Omits/downplays: ${story.campSynthesis.center.omittedOrDownplayed}`,
    '',
    'RIGHT-LEANING CAMP SYNTHESIS (attribute, do not adopt):',
    `  Emphasis: ${story.campSynthesis.right.emphasisHeadline}`,
    `  Argument: ${story.campSynthesis.right.argumentSummary}`,
    `  Omits/downplays: ${story.campSynthesis.right.omittedOrDownplayed}`,
    '',
    'CONTESTED TERMINOLOGY (same concept, three vocabularies):',
    ...story.lexiconDiff.map(
      (row) =>
        `  - ${row.concept}: left=${row.leftTerm} | wire=${row.centerTerm} | right=${row.rightTerm} (${row.contextNote})`
    ),
    '',
    'SOURCE DISPATCHES (for attribution and context):',
    sourceLines,
    '',
    'Write the article now. Do not include a source list. Do not add any fact not present above.',
  ]
    .filter(Boolean)
    .join('\n');

  return { system, user };
}
