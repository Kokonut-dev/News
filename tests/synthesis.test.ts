import { describe, expect, it } from 'vitest';
import { INITIAL_STORY_CLUSTERS } from '../shared/stories';
import { SOURCE_MAP } from '../shared/sources';
import {
  buildCentralArticle,
  centralArticleToPlainText,
} from '../shared/synthesis';

const sample = INITIAL_STORY_CLUSTERS[0];

describe('Central Article synthesis (deterministic, source-grounded)', () => {
  const article = buildCentralArticle(sample, SOURCE_MAP, {});

  it('includes every agreed baseline fact verbatim inside the article body', () => {
    const section = article.sections.find((s) => s.id === 'documented');
    expect(section).toBeDefined();
    for (const fact of sample.agreedFacts) {
      const found = article.sections
        .flatMap((s) => s.paragraphs)
        .some((p) => p.includes(fact.trim().replace(/\s+/g, ' ')));
      expect(found, `missing fact: ${fact.slice(0, 60)}`).toBe(true);
    }
  });

  it('carries all three camp syntheses as attributed framing, never merged', () => {
    const framing = article.sections.find((s) => s.id === 'framing');
    expect(framing).toBeDefined();
    const joined = framing!.paragraphs.join(' ');
    expect(joined).toContain(sample.campSynthesis.left.emphasisHeadline.replace(/\.$/, ''));
    expect(joined).toContain(sample.campSynthesis.center.emphasisHeadline.replace(/\.$/, ''));
    expect(joined).toContain(sample.campSynthesis.right.emphasisHeadline.replace(/\.$/, ''));
  });

  it('publishes omission audits for all three camps', () => {
    const omissions = article.sections.find((s) => s.id === 'omissions');
    expect(omissions).toBeDefined();
    const joined = omissions!.paragraphs.join(' ');
    expect(joined).toContain(sample.campSynthesis.left.omittedOrDownplayed.trim());
    expect(joined).toContain(sample.campSynthesis.center.omittedOrDownplayed.trim());
    expect(joined).toContain(sample.campSynthesis.right.omittedOrDownplayed.trim());
  });

  it('lists every source dispatch with a working URL and lean label', () => {
    expect(article.sources.length).toBe(sample.articles.length);
    for (const src of article.sources) {
      expect(src.url.length).toBeGreaterThan(3);
      expect(src.leanLabel).toMatch(/Left|Center|Right/);
      expect(src.rigorScore).toBeGreaterThanOrEqual(0);
    }
  });

  it('discloses bias adjustments and verification guardrail explicitly', () => {
    expect(article.biasAdjustments.length).toBeGreaterThanOrEqual(4);
    const joined = article.biasAdjustments.join(' ');
    expect(joined).toContain(article.verificationLabel);
  });

  it('computes a sane word count and reading time', () => {
    expect(article.wordCount).toBeGreaterThan(300);
    expect(article.readingTimeMin).toBeGreaterThanOrEqual(2);
  });

  it('is deterministic — identical inputs produce identical output', () => {
    const a = buildCentralArticle(sample, SOURCE_MAP, {});
    const b = buildCentralArticle(sample, SOURCE_MAP, {});
    expect(JSON.stringify(a)).toBe(JSON.stringify(b));
  });

  it('produces chunk-free plain text suitable for clipboard export', () => {
    const text = centralArticleToPlainText(article);
    expect(text).toContain(sample.neutralHeadline.toUpperCase());
    expect(text).toContain('SOURCES');
    for (const s of article.sources) {
      expect(text).toContain(s.url);
    }
  });
});
