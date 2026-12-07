import React from 'react';
import { Trash2 } from 'lucide-react';
import { NewsSource, PoliticalLean } from '../../shared/types';
import { SpectrumBar } from './SpectrumBar';
import { formatLeanLabel, formatOwnershipLabel } from '../utils/labels';

export interface ReadLedgerEntry {
  articleId: string;
  headline: string;
  sourceId: string;
  effectiveLean: PoliticalLean;
  rigorScore: number;
  deskType: string;
  readAt: string;
}

interface Props {
  entries: ReadLedgerEntry[];
  sourcesMap: Record<string, NewsSource>;
  onClearLedger: () => void;
}

export const ReadingDietView: React.FC<Props> = ({ entries, sourcesMap, onClearLedger }) => {
  const left = entries.filter((e) => e.effectiveLean === 'left').length;
  const leanLeft = entries.filter((e) => e.effectiveLean === 'lean-left').length;
  const center = entries.filter((e) => e.effectiveLean === 'center').length;
  const leanRight = entries.filter((e) => e.effectiveLean === 'lean-right').length;
  const right = entries.filter((e) => e.effectiveLean === 'right').length;
  const total = entries.length || 1;

  const leftWingPct = Math.round(((left + leanLeft) / total) * 100);
  const rightWingPct = Math.round(((leanRight + right) / total) * 100);
  const centerPct = entries.length === 0 ? 0 : Math.max(0, 100 - leftWingPct - rightWingPct);

  const avgRigor =
    entries.length > 0
      ? Math.round(entries.reduce((acc, e) => acc + e.rigorScore, 0) / entries.length)
      : 0;

  const opinionShare =
    entries.length > 0
      ? Math.round(
          (entries.filter((e) => e.deskType === 'opinion').length / entries.length) * 100
        )
      : 0;

  return (
    <div style={{ padding: '24px 0 64px' }}>
      <section className="dossier-header" style={{ marginBottom: '24px' }}>
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: '12px',
          }}
        >
          <div>
            <div className="mono" style={{ fontSize: '11.5px', color: 'var(--ink-muted)' }}>
              LOCAL-ONLY MEDIA DIET LEDGER (ZERO REMOTE TRACKING)
            </div>
            <h1 className="dossier-title" style={{ fontSize: '28px', margin: '8px 0' }}>
              Personal Reading Balance & Ownership Exposure
            </h1>
          </div>
          {entries.length > 0 && (
            <button type="button" className="btn-editorial" onClick={onClearLedger}>
              <Trash2 size={13} /> Clear Local Reading Ledger
            </button>
          )}
        </div>

        <p className="dossier-subhead" style={{ marginBottom: '18px' }}>
          Stored exclusively in your browser’s <code>localStorage</code>. Tracks not just Left vs.
          Right exposure, but also whether your diet skews toward Opinion desks or single ownership
          classes.
        </p>

        {entries.length > 0 ? (
          <>
            <SpectrumBar
              distribution={{
                left,
                leanLeft,
                center,
                leanRight,
                right,
                total: entries.length,
                leftWingPct,
                centerPct,
                rightWingPct,
              }}
            />
            <div
              className="mono"
              style={{
                display: 'flex',
                gap: '24px',
                marginTop: '16px',
                paddingTop: '14px',
                borderTop: '1px solid var(--rule-hairline)',
                fontSize: '12px',
                flexWrap: 'wrap',
              }}
            >
              <span>
                DISPATCHES LOGGED: <strong>{entries.length}</strong>
              </span>
              <span>
                MEAN REPORTING RIGOR: <strong>{avgRigor}/100</strong>
              </span>
              <span>
                OPINION DESK SHARE: <strong>{opinionShare}%</strong>
              </span>
            </div>
          </>
        ) : (
          <div
            style={{
              padding: '18px',
              background: 'var(--bg-subtle)',
              border: '1px solid var(--rule-hairline)',
              fontSize: '13.5px',
            }}
          >
            No articles logged yet. Open any story dossier and click <strong>Log Read</strong> or
            visit an outlet link to inspect your cumulative media diet here.
          </div>
        )}
      </section>

      {entries.length > 0 && (
        <div className="panel-box" style={{ padding: 0, overflowX: 'auto' }}>
          <table className="editorial-table">
            <thead>
              <tr>
                <th>Headline</th>
                <th>Publication</th>
                <th>Desk</th>
                <th>Article Lean</th>
                <th>Rigor</th>
                <th>Ownership Class</th>
              </tr>
            </thead>
            <tbody>
              {entries.map((entry) => {
                const src = sourcesMap[entry.sourceId];
                return (
                  <tr key={entry.articleId}>
                    <td className="serif" style={{ fontWeight: 600 }}>
                      {entry.headline}
                    </td>
                    <td>{src?.name || entry.sourceId}</td>
                    <td className="mono" style={{ fontSize: '11.5px', textTransform: 'uppercase' }}>
                      {entry.deskType}
                    </td>
                    <td>
                      <span className={`lean-pill ${entry.effectiveLean}`}>
                        {formatLeanLabel(entry.effectiveLean)}
                      </span>
                    </td>
                    <td className="mono">{entry.rigorScore}/100</td>
                    <td style={{ fontSize: '12px', color: 'var(--ink-secondary)' }}>
                      {src ? formatOwnershipLabel(src.ownershipType) : 'Independent'}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};
