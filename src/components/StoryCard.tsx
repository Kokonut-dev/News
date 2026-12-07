import React, { useState } from 'react';
import { ArrowUpRight, Columns3, FileCheck2, AlertTriangle } from 'lucide-react';
import { NewsSource, PoliticalLean, StoryCluster } from '../../shared/types';
import {
  computeCoverageDistribution,
  extractKeyEntities,
  resolveEffectiveLean,
} from '../../shared/analyzer';
import { SpectrumBar } from './SpectrumBar';
import {
  formatLeanLabel,
  formatOwnershipLabel,
  formatRelativeUtc,
  formatVerificationLabel,
} from '../utils/labels';

interface Props {
  story: StoryCluster;
  isLead?: boolean;
  sourcesMap: Record<string, NewsSource>;
  customOverrides: Record<string, PoliticalLean>;
  onOpenStory: (storyId: string, focus?: 'article' | 'dossier') => void;
}

export const StoryCard: React.FC<Props> = ({
  story,
  isLead = false,
  sourcesMap,
  customOverrides,
  onOpenStory,
}) => {
  const [showHeadlinesInline, setShowHeadlinesInline] = useState<boolean>(isLead);

  const dist = computeCoverageDistribution(story.articles, customOverrides, sourcesMap);

  const leftSample = story.articles.find((a) => {
    const l = resolveEffectiveLean(a, customOverrides, sourcesMap);
    return l === 'left' || l === 'lean-left';
  });
  const centerSample = story.articles.find(
    (a) => resolveEffectiveLean(a, customOverrides, sourcesMap) === 'center'
  );
  const rightSample = story.articles.find((a) => {
    const l = resolveEffectiveLean(a, customOverrides, sourcesMap);
    return l === 'right' || l === 'lean-right';
  });

  const isDeveloping = story.verificationStatus === 'developing-single-source';

  const topicTags = React.useMemo(() => {
    const pool = `${story.neutralHeadline} ${story.agreedFacts.join(' ')}`;
    return [...extractKeyEntities(pool)].slice(0, 4);
  }, [story]);

  return (
    <article className={isLead ? 'lead-dispatch' : 'story-card'}>
      <div className="story-meta-row">
        <div className="kicker-group">
          {isLead && (
            <>
              <span
                className="mono"
                style={{
                  background: 'var(--ink-primary)',
                  color: 'var(--bg-sheet)',
                  padding: '1px 6px',
                  fontSize: '10.5px',
                  fontWeight: 700,
                }}
              >
                LEAD DISPATCH
              </span>
              <span className="meta-sep">·</span>
            </>
          )}
          <span className="kicker-cat">{story.category}</span>
          <span className="meta-sep">·</span>
          <span className="mono">{story.dateline}</span>
          <span className="meta-sep">·</span>
          <span className="mono">{story.wireCode}</span>
        </div>

        <div className="kicker-group">
          <span className={`verification-tag ${isDeveloping ? 'caution' : 'verified'}`}>
            {isDeveloping ? <AlertTriangle size={12} /> : <FileCheck2 size={12} />}
            {formatVerificationLabel(story.verificationStatus)}
          </span>
          <span className="mono">{formatRelativeUtc(story.updatedAt)}</span>
        </div>
      </div>

      <h2 className={isLead ? 'lead-headline' : 'story-card-headline'}>
        <button
          type="button"
          className="headline-open-btn"
          onClick={() => onOpenStory(story.id)}
          aria-label={`Open full central article: ${story.neutralHeadline}`}
        >
          {story.neutralHeadline}
        </button>
      </h2>

      <p className={isLead ? 'lead-subhead' : 'story-card-subhead'}>{story.subhead}</p>

      {topicTags.length > 0 && (
        <ul className="topic-tag-row" aria-label="Topic tags">
          {topicTags.map((tag) => (
            <li key={tag} className="topic-tag">
              #{tag}
            </li>
          ))}
        </ul>
      )}

      {showHeadlinesInline && (
        <div className="tri-headline-grid">
          <div className="tri-col" style={{ background: 'var(--tint-left)' }}>
            <div className="tri-col-header">
              <span style={{ color: 'var(--lean-left-strong)', fontWeight: 700 }}>
                Left / Lean-Left Frame
              </span>
              <span>
                {leftSample
                  ? `${sourcesMap[leftSample.sourceId]?.name || leftSample.sourceId}${
                      leftSample.deskType === 'opinion' ? ' (Opinion)' : ''
                    }`
                  : 'Uncovered'}
              </span>
            </div>
            <p className="tri-col-headline">
              {leftSample
                ? `“${leftSample.headline}”`
                : 'No major Left-leaning coverage recorded in this cluster.'}
            </p>
            {leftSample && (
              <span className="tri-col-note">
                Owner:{' '}
                {sourcesMap[leftSample.sourceId]
                  ? formatOwnershipLabel(sourcesMap[leftSample.sourceId].ownershipType)
                  : '—'}
              </span>
            )}
          </div>

          <div className="tri-col">
            <div className="tri-col-header">
              <span style={{ color: 'var(--lean-center)', fontWeight: 700 }}>
                Center / Wire Frame
              </span>
              <span>
                {centerSample
                  ? sourcesMap[centerSample.sourceId]?.name || centerSample.sourceId
                  : 'Uncovered'}
              </span>
            </div>
            <p className="tri-col-headline">
              {centerSample
                ? `“${centerSample.headline}”`
                : 'No Center wire dispatch recorded in this cluster.'}
            </p>
            {centerSample && (
              <span className="tri-col-note">
                Owner:{' '}
                {sourcesMap[centerSample.sourceId]
                  ? formatOwnershipLabel(sourcesMap[centerSample.sourceId].ownershipType)
                  : '—'}
              </span>
            )}
          </div>

          <div className="tri-col" style={{ background: 'var(--tint-right)' }}>
            <div className="tri-col-header">
              <span style={{ color: 'var(--lean-right-strong)', fontWeight: 700 }}>
                Right / Lean-Right Frame
              </span>
              <span>
                {rightSample
                  ? `${sourcesMap[rightSample.sourceId]?.name || rightSample.sourceId}${
                      rightSample.deskType === 'opinion' ? ' (Opinion)' : ''
                    }`
                  : 'Uncovered'}
              </span>
            </div>
            <p className="tri-col-headline">
              {rightSample
                ? `“${rightSample.headline}”`
                : 'Coverage Asymmetry: Minimal Right-leaning dispatches on this story.'}
            </p>
            {rightSample && (
              <span className="tri-col-note">
                Owner:{' '}
                {sourcesMap[rightSample.sourceId]
                  ? formatOwnershipLabel(sourcesMap[rightSample.sourceId].ownershipType)
                  : '—'}
              </span>
            )}
          </div>
        </div>
      )}

      <SpectrumBar distribution={dist} />

      <div className="story-card-footer">
        <div className="source-chiclets">
          {story.articles.map((art) => {
            const src = sourcesMap[art.sourceId];
            const effLean = resolveEffectiveLean(art, customOverrides, sourcesMap);
            return (
              <span
                key={art.id}
                className="source-chiclet"
                title={`${src?.name || art.sourceId} (${formatLeanLabel(effLean)}, ${
                  art.deskType
                } desk) — Rigor ${art.articleRigorScore}/100`}
              >
                <span className={`lean-dot dot-${effLean}`} />
                {src?.shortCode || art.sourceId.toUpperCase()}
                {art.deskType === 'opinion' ? '·OP' : ''}
              </span>
            );
          })}
        </div>

        <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
          <button
            type="button"
            className="btn-editorial"
            onClick={() => setShowHeadlinesInline((prev) => !prev)}
          >
            <Columns3 size={13} />
            {showHeadlinesInline ? 'Hide Headlines' : 'Compare 3 Headlines'}
          </button>
          <button
            type="button"
            className="btn-editorial-solid"
            onClick={() => onOpenStory(story.id, 'article')}
          >
            Read Full Article
            <ArrowUpRight size={13} aria-hidden="true" />
          </button>
        </div>
      </div>
    </article>
  );
};
