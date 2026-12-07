import React, { useState } from 'react';
import { AlertTriangle, FileCheck2, ArrowUpRight, Filter } from 'lucide-react';
import { NewsSource, PoliticalLean, StoryCluster } from '../../shared/types';
import { computeCoverageDistribution } from '../../shared/analyzer';
import { SpectrumBar } from './SpectrumBar';
import { formatVerificationLabel } from '../utils/labels';

interface Props {
  stories: StoryCluster[];
  sourcesMap: Record<string, NewsSource>;
  customOverrides: Record<string, PoliticalLean>;
  onOpenStory: (storyId: string) => void;
}

export const AsymmetryView: React.FC<Props> = ({
  stories,
  sourcesMap,
  customOverrides,
  onOpenStory,
}) => {
  const [hideUnverified, setHideUnverified] = useState<boolean>(false);
  const [directionFilter, setDirectionFilter] = useState<'all' | 'left-heavy' | 'right-heavy'>(
    'all'
  );

  const asymmetricStories = stories.filter((s) => {
    if (s.asymmetry.skewDirection === 'balanced' && s.asymmetry.asymmetryScore < 30) {
      return false;
    }
    if (hideUnverified && s.verificationStatus === 'developing-single-source') {
      return false;
    }
    if (directionFilter !== 'all' && s.asymmetry.skewDirection !== directionFilter) {
      return false;
    }
    return true;
  });

  return (
    <div style={{ padding: '24px 0 64px' }}>
      <section className="dossier-header" style={{ marginBottom: '24px' }}>
        <div className="mono" style={{ fontSize: '11.5px', color: 'var(--ink-muted)' }}>
          COVERAGE ASYMMETRY & BLINDSPOT VERIFICATION DESK
        </div>
        <h1 className="dossier-title" style={{ fontSize: '28px' }}>
          Asymmetric Story Selection — With Primary-Source Guardrails
        </h1>
        <p className="dossier-subhead" style={{ marginBottom: '16px' }}>
          Peer research into Ground News’s “Blindspot” feed found a recurring flaw: sometimes one
          side ignores a story because it is genuinely inconvenient, and other times because the
          underlying claim is single-sourced or unverified. Here, every asymmetric cluster carries an
          explicit <strong>Verification Guardrail</strong> and allows filtering out developing claims.
        </p>

        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            paddingTop: '14px',
            borderTop: '1px solid var(--rule-hairline)',
            flexWrap: 'wrap',
            gap: '12px',
          }}
        >
          <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
            {(
              [
                ['all', 'All Asymmetric Stories'],
                ['left-heavy', 'Overlooked by Right (Left-Heavy Coverage)'],
                ['right-heavy', 'Overlooked by Left (Right-Heavy Coverage)'],
              ] as const
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                className={`desk-chip ${directionFilter === key ? 'active' : ''}`}
                aria-pressed={directionFilter === key}
                onClick={() => setDirectionFilter(key)}
              >
                {label}
              </button>
            ))}
          </div>

          <label
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '8px',
              fontSize: '13px',
              cursor: 'pointer',
              fontWeight: 600,
            }}
          >
            <input
              type="checkbox"
              checked={hideUnverified}
              onChange={(e) => setHideUnverified(e.target.checked)}
            />
            <Filter size={13} />
            Strict Guardrail: Hide Developing / Single-Source Claims
          </label>
        </div>
      </section>

      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fill, minmax(440px, 1fr))',
          gap: '20px',
        }}
      >
        {asymmetricStories.map((story) => {
          const dist = computeCoverageDistribution(story.articles, customOverrides, sourcesMap);
          const isDeveloping = story.verificationStatus === 'developing-single-source';

          return (
            <article key={story.id} className="panel-box" style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: '14px' }}>
              <div>
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    marginBottom: '10px',
                    gap: '8px',
                    flexWrap: 'wrap',
                  }}
                >
                  <span className={`asymmetry-badge ${story.asymmetry.skewDirection}`} style={{ margin: 0 }}>
                    {story.asymmetry.skewDirection === 'left-heavy'
                      ? 'Right Blindspot · Covered Mostly by Left/Center'
                      : 'Left Blindspot · Covered Mostly by Right/Center'}
                  </span>
                  <span className={`verification-tag ${isDeveloping ? 'caution' : 'verified'}`}>
                    {isDeveloping ? <AlertTriangle size={12} /> : <FileCheck2 size={12} />}
                    {formatVerificationLabel(story.verificationStatus)}
                  </span>
                </div>

                <h2 style={{ fontSize: '21px', lineHeight: 1.25, margin: '0 0 8px' }}>
                  <button
                    type="button"
                    className="headline-open-btn serif"
                    onClick={() => onOpenStory(story.id)}
                    aria-label={`Open full central article: ${story.neutralHeadline}`}
                  >
                    {story.neutralHeadline}
                  </button>
                </h2>

                <p style={{ fontSize: '13.5px', color: 'var(--ink-secondary)', margin: '0 0 12px' }}>
                  {story.subhead}
                </p>

                <SpectrumBar distribution={dist} />

                <div
                  style={{
                    marginTop: '14px',
                    padding: '12px',
                    background: 'var(--bg-subtle)',
                    borderLeft: '2px solid var(--rule-heavy)',
                    fontSize: '12.5px',
                  }}
                >
                  <div style={{ marginBottom: '6px' }}>
                    <strong>Why Coverage Skews: </strong>
                    {story.asymmetry.driverExplanation}
                  </div>
                  <div>
                    <strong>Sourcing Audit: </strong>
                    {story.asymmetry.verificationGuardrail}
                  </div>
                </div>
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
                <button
                  type="button"
                  className="btn-editorial-solid"
                  onClick={() => onOpenStory(story.id)}
                >
                  Inspect Framing Dossier <ArrowUpRight size={13} />
                </button>
              </div>
            </article>
          );
        })}
      </div>

      {asymmetricStories.length === 0 && (
        <div className="panel-box" style={{ textAlign: 'center', padding: '40px' }}>
          No stories match the active asymmetry and verification filters.
        </div>
      )}
    </div>
  );
};
