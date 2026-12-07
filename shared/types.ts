export type PoliticalLean =
  | 'left'
  | 'lean-left'
  | 'center'
  | 'lean-right'
  | 'right';

export type DeskType =
  | 'news'
  | 'investigative'
  | 'analysis'
  | 'opinion';

export type OwnershipType =
  | 'nonprofit-trust'
  | 'publicly-traded'
  | 'private-family-billionaire'
  | 'public-service-state'
  | 'independent-employee'
  | 'cooperative-wire';

export type RigorTier =
  | 'primary-sourced'
  | 'high-standards'
  | 'mixed-interpretive'
  | 'advocacy-driven';

export type StoryCategory =
  | 'World'
  | 'Policy & Law'
  | 'Economy & Trade'
  | 'Tech & Security'
  | 'Climate & Health';

export type VerificationStatus =
  | 'multi-wire-verified'
  | 'primary-document-backed'
  | 'developing-single-source';

export interface RaterBreakdown {
  allsides?: PoliticalLean | 'Unrated';
  adFontesBiasScore: number; // -30 (far left) to +30 (far right)
  adFontesRigorScore: number; // 0 to 64 (Ad Fontes scale, >40 is strong fact reporting)
  mbfc?: string;
  editorialAuditNote: string;
}

export interface NewsSource {
  id: string;
  name: string;
  shortCode: string;
  domain: string;
  country: string;
  founded: number;
  defaultLean: PoliticalLean;
  opinionDeskLean?: PoliticalLean;
  rigorTier: RigorTier;
  rigorScore: number; // 0-100 normalized reporting rigor
  ownershipType: OwnershipType;
  ownerName: string;
  fundingModel: string;
  raters: RaterBreakdown;
}

export interface StoryArticle {
  id: string;
  sourceId: string;
  headline: string;
  excerpt: string;
  url: string;
  publishedAt: string; // ISO string
  deskType: DeskType;
  articleLeanOverride?: PoliticalLean; // e.g., WSJ Opinion leans right while WSJ News leans center
  articleRigorScore: number; // 0-100 specific to this piece
  articleAxisScore: number; // -100 (Left) to +100 (Right) specific to this article's framing
  loadedTerms: string[];
  primarySourcesCited: number;
  framingNote: string;
  isWireOrigin?: boolean;
}

export interface LexiconComparison {
  concept: string;
  leftTerm: string;
  centerTerm: string;
  rightTerm: string;
  contextNote: string;
}

export interface CampSynthesis {
  emphasisHeadline: string;
  argumentSummary: string;
  omittedOrDownplayed: string;
}

export interface AsymmetryDetail {
  skewDirection: 'left-heavy' | 'right-heavy' | 'balanced';
  asymmetryScore: number; // 0 to 100
  driverExplanation: string;
  verificationGuardrail: string;
}

export interface StoryCluster {
  id: string;
  wireCode: string;
  category: StoryCategory;
  dateline: string;
  updatedAt: string;
  neutralHeadline: string;
  subhead: string;
  verificationStatus: VerificationStatus;
  primaryDocumentLabel?: string;
  agreedFacts: string[];
  campSynthesis: {
    left: CampSynthesis;
    center: CampSynthesis;
    right: CampSynthesis;
  };
  lexiconDiff: LexiconComparison[];
  asymmetry: AsymmetryDetail;
  articles: StoryArticle[];
  isCustomIngested?: boolean;
}

export interface CoverageDistribution {
  left: number;
  leanLeft: number;
  center: number;
  leanRight: number;
  right: number;
  total: number;
  leftWingPct: number; // left + leanLeft
  centerPct: number;
  rightWingPct: number; // leanRight + right
}

export interface RssFeedSubscription {
  id: string;
  sourceId: string;
  name: string;
  feedUrl: string;
  category: StoryCategory;
  enabled: boolean;
  lastPolledAt: string | null;
  lastStatus: 'never' | 'ok' | 'network-restricted' | 'error';
  lastError: string | null;
  itemsIngested: number;
}

export interface PollerStatusSummary {
  totalFeeds: number;
  enabledFeeds: number;
  lastCycleAt: string | null;
  autoPollMinutes: number;
  persistedClustersCount: number;
  persistedDispatchesCount: number;
  databasePath: string;
}

export interface StaticWireSnapshot {
  generatedAt: string;
  mode: 'github-actions-live' | 'seeded-fallback';
  feedsAttempted: number;
  feedsSucceeded: number;
  rawDispatchesFetched: number;
  liveClusterCount: number;
  feeds: RssFeedSubscription[];
  stories: StoryCluster[];
}

export interface AnalyzedHeadlineResult {
  headline: string;
  excerpt: string;
  detectedSourceId?: string;
  detectedSourceName: string;
  inferredLean: PoliticalLean;
  axisScore: number;
  inferredDesk: DeskType;
  rigorEstimate: number;
  loadedTermsFound: Array<{
    term: string;
    leanSignal: 'left' | 'right' | 'sensational';
    neutralAlternative: string;
  }>;
}
