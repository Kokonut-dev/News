import { describe, expect, it } from 'vitest';
import { INITIAL_STORY_CLUSTERS } from '../shared/stories';
import { SOURCE_MAP } from '../shared/sources';
import { buildCentralArticle } from '../shared/synthesis';
import { buildSynthesisPrompt } from '../shared/llm-prompt';

const sample = INITIAL_STORY_CLUSTERS[0];
const article = buildCentralArticle(sample, SOURCE_MAP, {});
const { system, user } = buildSynthesisPrompt(sample, article);

describe('Free-LLM grounded synthesis prompt', () => {
  it('carries every agreed baseline fact into the user payload', () => {
    for (const fact of sample.agreedFacts) {
      expect(user).toContain(fact.trim());
    }
  });

  it('includes all three camp syntheses with attribution framing', () => {
    expect(user).toContain(sample.campSynthesis.left.emphasisHeadline);
    expect(user).toContain(sample.campSynthesis.center.emphasisHeadline);
    expect(user).toContain(sample.campSynthesis.right.emphasisHeadline);
    expect(user).toContain(sample.campSynthesis.left.omittedOrDownplayed);
  });

  it('includes contested terminology rows', () => {
    for (const row of sample.lexiconDiff) {
      expect(user).toContain(row.concept);
      expect(user).toContain(row.leftTerm);
      expect(user).toContain(row.rightTerm);
    }
  });

  it('lists every source dispatch with URL for attribution', () => {
    for (const s of article.sources) {
      expect(user).toContain(s.url);
    }
  });

  it('hard-constrains the model: grounding, attribution, neutral register', () => {
    expect(system).toMatch(/Never invent/i);
    expect(system).toMatch(/Attribute/i);
    expect(system).toMatch(/GROUNDING/i);
  });

  it('is deterministic', () => {
    const again = buildSynthesisPrompt(sample, buildCentralArticle(sample, SOURCE_MAP, {}));
    expect(JSON.stringify(again)).toBe(JSON.stringify({ system, user }));
  });
});
