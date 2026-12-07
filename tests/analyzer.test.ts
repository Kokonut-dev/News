import { describe, expect, it } from 'vitest';
import {
  analyzeHeadlineAndText,
  clusterRawDispatches,
  computeCoverageDistribution,
  resolveEffectiveLean,
} from '../shared/analyzer';
import { INITIAL_STORY_CLUSTERS } from '../shared/stories';
import { SOURCE_MAP } from '../shared/sources';

describe('PARALLAX Framing & Clustering Engine', () => {
  it('distinguishes WSJ News (Center) from WSJ Opinion (Right) at the article level', () => {
    const wsjNewsAudit = analyzeHeadlineAndText(
      'EU proposes 3% digital levy ahead of December 17 summit',
      'Finance ministers weigh €5.9 billion revenue estimate.',
      'wsj.com'
    );
    const wsjOpinionAudit = analyzeHeadlineAndText(
      'Opinion: Europe Launches Another Punitive Tech Shakedown',
      'Brussels bureaucrats push a 3% revenue grab.',
      'wsj.com'
    );

    expect(wsjNewsAudit.inferredDesk).toBe('news');
    expect(wsjNewsAudit.inferredLean).toBe('center');

    expect(wsjOpinionAudit.inferredDesk).toBe('opinion');
    expect(wsjOpinionAudit.inferredLean).toBe('right');
    expect(wsjOpinionAudit.loadedTermsFound.length).toBeGreaterThanOrEqual(2);
    expect(wsjOpinionAudit.rigorEstimate).toBeLessThan(wsjNewsAudit.rigorEstimate);
  });

  it('flags left-coded and right-coded framing lexicon with neutral alternatives', () => {
    const leftAudit = analyzeHeadlineAndText(
      'Corporate super-profits soar as Silicon Valley giants mount Big Tech lobbying blitz',
      '',
      'jacobin.com'
    );
    expect(leftAudit.inferredLean).toBe('left');
    expect(leftAudit.loadedTermsFound.map((t) => t.term)).toContain('corporate super-profits');

    const rightAudit = analyzeHeadlineAndText(
      'Senate moves to shut down smuggling pipeline as woke bureaucrats stall',
      '',
      'freebeacon.com'
    );
    expect(rightAudit.inferredLean).toBe('right');
    expect(rightAudit.loadedTermsFound.map((t) => t.term)).toContain('smuggling pipeline');
  });

  it('clusters multi-outlet dispatches on the same event while keeping distinct events separate', () => {
    const clusters = clusterRawDispatches([
      {
        sourceHint: 'reuters.com',
        headline: 'UN global tax convention talks stall in New Delhi over digital profit rules',
        excerpt: 'Finance ministries debate cross-border digital tax rules.',
      },
      {
        sourceHint: 'theguardian.com',
        headline: 'Rich countries stall UN global tax convention talks in New Delhi over digital tax',
        excerpt: 'Campaigners push for cross-border digital profit rules.',
      },
      {
        sourceHint: 'bbc.com',
        headline: 'Record El Nino brings severe drought to Fiji water reservoirs',
        excerpt: 'Meteorologists warn Pacific warming continues through March.',
      },
    ]);

    expect(clusters.length).toBe(2);
    const taxCluster = clusters.find((c) => c.articles.length === 2);
    expect(taxCluster).toBeDefined();
    expect(taxCluster?.neutralHeadline).toContain('UN global tax convention');
  });

  it('computes coverage distribution and honors local reader source overrides', () => {
    const leadStory = INITIAL_STORY_CLUSTERS[0];
    const baseDist = computeCoverageDistribution(leadStory.articles, {}, SOURCE_MAP);
    expect(baseDist.total).toBe(leadStory.articles.length);
    expect(baseDist.leftWingPct + baseDist.centerPct + baseDist.rightWingPct).toBe(100);

    // Override politico-eu from center to lean-left and verify resolution
    const pleArticle = leadStory.articles.find((a) => a.sourceId === 'politico-eu')!;
    expect(resolveEffectiveLean(pleArticle, {}, SOURCE_MAP)).toBe('center');
    expect(resolveEffectiveLean(pleArticle, { 'politico-eu': 'lean-left' }, SOURCE_MAP)).toBe(
      'lean-left'
    );
  });
});
