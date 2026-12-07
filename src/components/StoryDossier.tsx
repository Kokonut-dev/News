import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  ExternalLink,
  FileCheck2,
  AlertTriangle,
  Building2,
  Scale,
  BookOpenCheck,
} from 'lucide-react';
import { NewsSource, PoliticalLean, StoryArticle, StoryCluster } from '../../shared/types';
import { computeCoverageDistribution, resolveEffectiveLean } from '../../shared/analyzer';
import { SpectrumBar } from './SpectrumBar';
import { DispersionMatrix } from './DispersionMatrix';
import {
  formatLeanLabel,
  formatOwnershipLabel,
  formatRelativeUtc,
  formatVerificationLabel,
} from '../utils/labels';

interface Props {
  story: StoryCluster;
  sourcesMap: Record<string, NewsSource>;
  customOverrides: Record<string, PoliticalLean>;
  readArticleIds: Set<string>;
  onRecordRead: (article: StoryArticle, effectiveLean: PoliticalLean) => void;
  onBack: () => void;
}

export const StoryDossier: React.FC<Props> = ({
  story,
  sourcesMap,
  customOverrides,
  readArticleIds,
  onRecordRead,
  onBack,
}) => {
  const [leanFilter, setLeanFilter] = useState<'all' | 'left-camp' | 'center' | 'right-camp'>(
    'all'
  );
  const [deskFilter, setDeskFilter] = useState<'all' | 'news-only' | 'opinion-only'>('all');

  const dist = computeCoverageDistribution(story.articles, customOverrides, sourcesMap);

  const ownershipBreakdown = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const art of story.articles) {
      const src = sourcesMap[art.sourceId];
      const label = src ? formatOwnershipLabel(src.ownershipType) : 'Independent';
      counts[label] = (counts[label] || 0) + 1;
    }
    return Object.entries(counts).sort((a, b) => b[1] - a[1]);
  }, [story.articles, sourcesMap]);

  const filteredArticles = useMemo(() => {
    return story.articles.filter((art) => {
      const lean = resolveEffectiveLean(art, customOverrides, sourcesMap);
      if (leanFilter === 'left-camp' && lean !== 'left' && lean !== 'lean-left') return false;
      if (leanFilter === 'center' && lean !== 'center') return false;
      if (leanFilter === 'right-camp' && lean !== 'right' && lean !== 'lean-right') return false;

      if (deskFilter === 'news-only' && art.deskType === 'opinion') return false;
      if (deskFilter === 'opinion-only' && art.deskType !== 'opinion') return false;
      return true;
    });
  }, [story.articles, customOverrides, sourcesMap, leanFilter, deskFilter]);

  const isDeveloping = story.verificationStatus === 'developing-single-source';

  return (
    <div className="dossier-wrap">
      <div className="dossier-backbar">
        <button type="button" className="btn-editorial" onClick={onBack}>
          <ArrowLeft size={14} />
          Return to Front Wire
        </button>
        <div className="mono" style={{ fontSize: '12px', color: 'var(--ink-muted)' }}>
          DISPATCH ID: {story.wireCode} · UPDATED {formatRelativeUtc(story.updatedAt)}
        </div>
      </div>

      {/* Header Sheet */}
      <section className="dossier-header">
        <div className="story-meta-row">
          <div className="kicker-group">
            <span className="kicker-cat">{story.category}</span>
            <span className="meta-sep">·</span>
            <span className="mono">{story.dateline}</span>
            {story.primaryDocumentLabel && (
              <>
                <span className="meta-sep">·</span>
                <span className="mono" style={{ color: 'var(--ink-secondary)' }}>
                  PRIMARY BASIS: {story.primaryDocumentLabel}
                </span>
              </>
            )}
          </div>
          <span className={`verification-tag ${isDeveloping ? 'caution' : 'verified'}`}>
            {isDeveloping ? <AlertTriangle size={12} /> : <FileCheck2 size={12} />}
            {formatVerificationLabel(story.verificationStatus)}
          </span>
        </div>

        <h1 className="dossier-title">{story.neutralHeadline}</h1>
        <p className="dossier-subhead">{story.subhead}</p>

        <SpectrumBar distribution={dist} />

        {/* Unpaywalled Ownership Transparency Strip */}
        <div
          style={{
            marginTop: '18px',
            paddingTop: '14px',
            borderTop: '1px solid var(--rule-hairline)',
            display: 'flex',
            flexWrap: 'wrap',
            gap: '14px',
            alignItems: 'center',
            fontSize: '12px',
          }}
        >
          <span
            className="mono"
            style={{
              fontWeight: 700,
              textTransform: 'uppercase',
              display: 'inline-flex',
              alignItems: 'center',
              gap: '5px',
            }}
          >
            <Building2 size={13} />
            Ownership Transparency (Open, Unpaywalled):
          </span>
          {ownershipBreakdown.map(([label, count]) => (
            <span
              key={label}
              className="mono"
              style={{
                padding: '2px 8px',
                background: 'var(--bg-subtle)',
                border: '1px solid var(--rule-hairline)',
              }}
            >
              {label}: <strong>{count}</strong>
            </span>
          ))}
        </div>
      </section>

      {/* Agreed Baseline Facts + 2D Rigor/Lean Dispersion */}
      <div className="dossier-two-col">
        <section className="panel-box">
          <h2 className="panel-heading">
            <span>Agreed Cross-Spectrum Baseline Facts</span>
            <span style={{ color: 'var(--ink-verified)' }}>
              {story.agreedFacts.length} Corroborated Points
            </span>
          </h2>
          <p style={{ fontSize: '12.5px', color: 'var(--ink-muted)', marginTop: 0 }}>
            Concrete dates, figures, votes, and official statements confirmed across Left, Center,
            and Right reporting—separated from editorial interpretation.
          </p>
          <ul className="facts-list">
            {story.agreedFacts.map((fact, idx) => (
              <li key={idx}>
                <span className="fact-index">0{idx + 1}</span>
                <span>{fact}</span>
              </li>
            ))}
          </ul>

          <div
            style={{
              marginTop: '18px',
              padding: '12px',
              background: 'var(--bg-subtle)',
              borderLeft: '3px solid var(--ink-primary)',
              fontSize: '12.5px',
            }}
          >
            <strong className="mono" style={{ fontSize: '11px', textTransform: 'uppercase' }}>
              Verification Guardrail:{' '}
            </strong>
            {story.asymmetry.verificationGuardrail}
          </div>
        </section>

        <section className="panel-box">
          <h2 className="panel-heading">
            <span>2D Positioning: Framing Axis × Reporting Rigor</span>
            <Scale size={14} />
          </h2>
          <p style={{ fontSize: '12.5px', color: 'var(--ink-muted)', marginTop: 0 }}>
            Balance is not accuracy. This plot separates an article’s ideological framing (horizontal)
            from its primary-source rigor and news-vs-opinion desk type (vertical).
          </p>
          <DispersionMatrix
            articles={story.articles}
            sourcesMap={sourcesMap}
            customOverrides={customOverrides}
          />
        </section>
      </div>

      {/* 3-Column Framing Synthesis + Explicit Omission Audit */}
      <section style={{ marginBottom: '24px' }}>
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'baseline',
            marginBottom: '10px',
          }}
        >
          <h2 className="panel-heading" style={{ margin: 0 }}>
            How Each Political Camp Frames This Event — And What Each Leaves Out
          </h2>
          <span className="mono" style={{ fontSize: '11px', color: 'var(--ink-muted)' }}>
            STEELMAN ARGUMENT + OMISSION AUDIT
          </span>
        </div>

        <div className="camp-matrix">
          <div className="camp-card left-camp">
            <div>
              <div className="camp-label" style={{ color: 'var(--lean-left-strong)' }}>
                Left & Lean-Left Synthesis
              </div>
              <h3 className="camp-emphasis">“{story.campSynthesis.left.emphasisHeadline}”</h3>
              <p className="camp-body">{story.campSynthesis.left.argumentSummary}</p>
            </div>
            <div className="omission-box">
              <div className="omission-title">Context Omitted or Downplayed</div>
              <div>{story.campSynthesis.left.omittedOrDownplayed}</div>
            </div>
          </div>

          <div className="camp-card center-camp">
            <div>
              <div className="camp-label" style={{ color: 'var(--lean-center)' }}>
                Center & Wire Synthesis
              </div>
              <h3 className="camp-emphasis">“{story.campSynthesis.center.emphasisHeadline}”</h3>
              <p className="camp-body">{story.campSynthesis.center.argumentSummary}</p>
            </div>
            <div className="omission-box">
              <div className="omission-title">Structural Blindspot of Wire Neutrality</div>
              <div>{story.campSynthesis.center.omittedOrDownplayed}</div>
            </div>
          </div>

          <div className="camp-card right-camp">
            <div>
              <div className="camp-label" style={{ color: 'var(--lean-right-strong)' }}>
                Right & Lean-Right Synthesis
              </div>
              <h3 className="camp-emphasis">“{story.campSynthesis.right.emphasisHeadline}”</h3>
              <p className="camp-body">{story.campSynthesis.right.argumentSummary}</p>
            </div>
            <div className="omission-box">
              <div className="omission-title">Context Omitted or Downplayed</div>
              <div>{story.campSynthesis.right.omittedOrDownplayed}</div>
            </div>
          </div>
        </div>
      </section>

      {/* Lexical Word-Choice Diff Table */}
      {story.lexiconDiff.length > 0 && (
        <section className="panel-box" style={{ marginBottom: '24px' }}>
          <h2 className="panel-heading">
            <span>Contested Terminology & Lexical Framing Diff</span>
            <span style={{ color: 'var(--ink-muted)' }}>WORD-CHOICE COMPARISON</span>
          </h2>
          <div style={{ overflowX: 'auto' }}>
            <table className="editorial-table">
              <thead>
                <tr>
                  <th>Underlying Concept</th>
                  <th>Left / Progressive Wording</th>
                  <th>Neutral / Wire Wording</th>
                  <th>Right / Conservative Wording</th>
                  <th>Editorial Context Note</th>
                </tr>
              </thead>
              <tbody>
                {story.lexiconDiff.map((row, i) => (
                  <tr key={i}>
                    <td style={{ fontWeight: 600 }}>{row.concept}</td>
                    <td className="term-left">{row.leftTerm}</td>
                    <td className="term-center">{row.centerTerm}</td>
                    <td className="term-right">{row.rightTerm}</td>
                    <td style={{ color: 'var(--ink-secondary)', fontSize: '12.5px' }}>
                      {row.contextNote}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* Full Source-by-Source Article Breakdown */}
      <section className="panel-box">
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: '12px',
            paddingBottom: '14px',
            borderBottom: '1px solid var(--rule-hairline)',
          }}
        >
          <div>
            <h2 className="panel-heading" style={{ margin: 0 }}>
              Source-by-Source Dispatches ({filteredArticles.length} of {story.articles.length})
            </h2>
            <div style={{ fontSize: '12px', color: 'var(--ink-muted)', marginTop: '3px' }}>
              Notice how News Reporting vs. Opinion Desks are rated at the article level—not flattened
              into a single publisher score.
            </div>
          </div>

          <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
            {(
              [
                ['all', 'All Spectrum'],
                ['left-camp', 'Left + Lean Left'],
                ['center', 'Center'],
                ['right-camp', 'Right + Lean Right'],
              ] as const
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                className={`desk-chip ${leanFilter === key ? 'active' : ''}`}
                onClick={() => setLeanFilter(key)}
              >
                {label}
              </button>
            ))}

            <select
              aria-label="Filter by desk type"
              className="editorial-select"
              style={{ width: 'auto', padding: '4px 8px', fontSize: '12px' }}
              value={deskFilter}
              onChange={(e) =>
                setDeskFilter(e.target.value as 'all' | 'news-only' | 'opinion-only')
              }
            >
              <option value="all">All Desks (News + Opinion)</option>
              <option value="news-only">Straight News & Analysis Only</option>
              <option value="opinion-only">Opinion & Editorials Only</option>
            </select>
          </div>
        </div>

        <div className="articles-comparison-grid">
          {filteredArticles.map((art) => {
            const src = sourcesMap[art.sourceId];
            const effLean = resolveEffectiveLean(art, customOverrides, sourcesMap);
            const isRead = readArticleIds.has(art.id);

            return (
              <div key={art.id} className="article-compare-card">
                <div>
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      gap: '8px',
                      marginBottom: '8px',
                      flexWrap: 'wrap',
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                      <strong style={{ fontSize: '13.5px' }}>
                        {src?.name || art.sourceId}
                      </strong>
                      <span className={`desk-badge ${art.deskType === 'opinion' ? 'opinion' : ''}`}>
                        {art.deskType}
                      </span>
                    </div>
                    <span className={`lean-pill ${effLean}`}>{formatLeanLabel(effLean)}</span>
                  </div>

                  <h3
                    className="serif"
                    style={{ fontSize: '17px', lineHeight: 1.3, margin: '0 0 8px' }}
                  >
                    {art.headline}
                  </h3>

                  <p
                    style={{
                      fontSize: '13.5px',
                      color: 'var(--ink-secondary)',
                      margin: '0 0 10px',
                    }}
                  >
                    {art.excerpt}
                  </p>

                  {art.loadedTerms.length > 0 && (
                    <div style={{ marginBottom: '8px', fontSize: '12px' }}>
                      <span
                        className="mono"
                        style={{ color: 'var(--ink-muted)', fontSize: '11px', marginRight: '6px' }}
                      >
                        LOADED PHRASING:
                      </span>
                      {art.loadedTerms.map((term) => (
                        <span key={term} className="loaded-term-chip">
                          “{term}”
                        </span>
                      ))}
                    </div>
                  )}

                  <div
                    style={{
                      fontSize: '12px',
                      color: 'var(--ink-muted)',
                      background: 'var(--bg-paper)',
                      padding: '8px 10px',
                      border: '1px solid var(--rule-hairline)',
                    }}
                  >
                    <strong style={{ color: 'var(--ink-secondary)' }}>Framing Audit: </strong>
                    {art.framingNote}
                  </div>
                </div>

                <div
                  style={{
                    borderTop: '1px solid var(--rule-hairline)',
                    paddingTop: '10px',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    fontSize: '11.5px',
                    color: 'var(--ink-muted)',
                    gap: '8px',
                    flexWrap: 'wrap',
                  }}
                >
                  <div className="mono">
                    Rigor <strong>{art.articleRigorScore}/100</strong> ·{' '}
                    {src ? src.ownerName.split('(')[0].trim() : 'Independent'}
                  </div>

                  <div style={{ display: 'flex', gap: '6px' }}>
                    <button
                      type="button"
                      className="btn-editorial"
                      style={{ padding: '4px 8px', fontSize: '11px' }}
                      onClick={() => onRecordRead(art, effLean)}
                    >
                      <BookOpenCheck size={12} />
                      {isRead ? 'Logged in Diet' : 'Log Read'}
                    </button>
                    {art.url && art.url !== '#' && (
                      <a
                        href={art.url}
                        target="_blank"
                        rel="noreferrer"
                        className="btn-editorial"
                        style={{ padding: '4px 8px', fontSize: '11px' }}
                        onClick={() => onRecordRead(art, effLean)}
                      >
                        Source <ExternalLink size={11} />
                      </a>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
};
