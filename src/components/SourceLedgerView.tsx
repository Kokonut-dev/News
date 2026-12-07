import React, { useMemo, useState } from 'react';
import { RotateCcw } from 'lucide-react';
import { NewsSource, OwnershipType, PoliticalLean } from '../../shared/types';
import { formatLeanLabel, formatOwnershipLabel } from '../utils/labels';

interface Props {
  sources: NewsSource[];
  customOverrides: Record<string, PoliticalLean>;
  onOverrideChange: (sourceId: string, lean: PoliticalLean | null) => void;
  onResetAllOverrides: () => void;
}

export const SourceLedgerView: React.FC<Props> = ({
  sources,
  customOverrides,
  onOverrideChange,
  onResetAllOverrides,
}) => {
  const [query, setQuery] = useState('');
  const [ownershipFilter, setOwnershipFilter] = useState<'all' | OwnershipType>('all');
  const [leanFilter, setLeanFilter] = useState<'all' | PoliticalLean>('all');

  const filteredSources = useMemo(() => {
    return sources.filter((src) => {
      const effLean = customOverrides[src.id] || src.defaultLean;
      if (ownershipFilter !== 'all' && src.ownershipType !== ownershipFilter) return false;
      if (leanFilter !== 'all' && effLean !== leanFilter) return false;
      if (query.trim()) {
        const q = query.toLowerCase();
        const hay = `${src.name} ${src.domain} ${src.ownerName} ${src.country}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [sources, customOverrides, ownershipFilter, leanFilter, query]);

  const overrideCount = Object.keys(customOverrides).length;

  return (
    <div style={{ padding: '24px 0 64px' }}>
      <section className="dossier-header" style={{ marginBottom: '24px' }}>
        <div className="mono" style={{ fontSize: '11.5px', color: 'var(--ink-muted)' }}>
          OPEN MEDIA OWNERSHIP & RATER PROVENANCE DIRECTORY
        </div>
        <h1 className="dossier-title" style={{ fontSize: '28px' }}>
          Source & Ownership Ledger ({sources.length} Indexed Publications)
        </h1>
        <p className="dossier-subhead" style={{ marginBottom: '16px' }}>
          Existing aggregators lock ownership and reliability ratings behind $40–$100/year paywalls
          while hiding sharp disagreements among AllSides, Ad Fontes Media, and Media Bias/Fact
          Check behind a single opaque average. Every source below exposes its exact parent owner,
          funding structure, news-vs-opinion desk split, and individual rater scores—and lets you
          calibrate any newsroom’s placement locally.
        </p>

        <div
          style={{
            display: 'flex',
            gap: '12px',
            flexWrap: 'wrap',
            alignItems: 'center',
            paddingTop: '14px',
            borderTop: '1px solid var(--rule-hairline)',
          }}
        >
          <input
            type="search"
            className="editorial-input"
            style={{ maxWidth: '280px' }}
            placeholder="Filter by outlet, owner, country..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />

          <select
            aria-label="Filter by ownership structure"
            className="editorial-select"
            style={{ width: 'auto' }}
            value={ownershipFilter}
            onChange={(e) => setOwnershipFilter(e.target.value as 'all' | OwnershipType)}
          >
            <option value="all">All Ownership Structures</option>
            <option value="nonprofit-trust">Nonprofit / Endowment Trust</option>
            <option value="cooperative-wire">Member Newsroom Cooperative</option>
            <option value="independent-employee">Independent / Journalist-Owned</option>
            <option value="publicly-traded">Publicly Traded Corp.</option>
            <option value="private-family-billionaire">Private / Billionaire-Controlled</option>
            <option value="public-service-state">Public / State-Funded</option>
          </select>

          <select
            aria-label="Filter by political lean"
            className="editorial-select"
            style={{ width: 'auto' }}
            value={leanFilter}
            onChange={(e) => setLeanFilter(e.target.value as 'all' | PoliticalLean)}
          >
            <option value="all">All Political Leans</option>
            <option value="left">Left</option>
            <option value="lean-left">Lean Left</option>
            <option value="center">Center</option>
            <option value="lean-right">Lean Right</option>
            <option value="right">Right</option>
          </select>

          {overrideCount > 0 && (
            <button type="button" className="btn-editorial" onClick={onResetAllOverrides}>
              <RotateCcw size={13} />
              Reset {overrideCount} Local {overrideCount === 1 ? 'Override' : 'Overrides'}
            </button>
          )}
        </div>
      </section>

      <div className="panel-box" style={{ padding: 0, overflowX: 'auto' }}>
        <table className="editorial-table">
          <thead>
            <tr>
              <th>Publication</th>
              <th>News vs. Opinion Lean</th>
              <th>Rigor</th>
              <th>Ownership & Ultimate Parent</th>
              <th>Independent Rater Provenance (Disaggregated)</th>
              <th>Local Calibration</th>
            </tr>
          </thead>
          <tbody>
            {filteredSources.map((src) => {
              const effective = customOverrides[src.id] || src.defaultLean;
              const isOverridden = Boolean(customOverrides[src.id]);

              return (
                <tr key={src.id}>
                  <td>
                    <div style={{ fontWeight: 700, fontSize: '14px' }}>{src.name}</div>
                    <div className="mono" style={{ fontSize: '11px', color: 'var(--ink-muted)' }}>
                      {src.domain} · {src.country} · Est. {src.founded}
                    </div>
                  </td>

                  <td>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '5px', alignItems: 'flex-start' }}>
                      <span className={`lean-pill ${effective}`}>
                        News: {formatLeanLabel(effective)}
                        {isOverridden ? ' *' : ''}
                      </span>
                      {src.opinionDeskLean && src.opinionDeskLean !== src.defaultLean && (
                        <span className={`lean-pill ${src.opinionDeskLean}`} style={{ opacity: 0.85 }}>
                          Opinion: {formatLeanLabel(src.opinionDeskLean)}
                        </span>
                      )}
                    </div>
                  </td>

                  <td className="mono">
                    <strong>{src.rigorScore}/100</strong>
                    <div style={{ fontSize: '10.5px', color: 'var(--ink-muted)' }}>
                      {src.rigorTier.replace('-', ' ')}
                    </div>
                  </td>

                  <td style={{ maxWidth: '270px' }}>
                    <div style={{ fontWeight: 600, fontSize: '12.5px' }}>
                      {formatOwnershipLabel(src.ownershipType)}
                    </div>
                    <div style={{ fontSize: '12px', color: 'var(--ink-secondary)' }}>
                      {src.ownerName}
                    </div>
                    <div style={{ fontSize: '11px', color: 'var(--ink-muted)', marginTop: '2px' }}>
                      Funding: {src.fundingModel}
                    </div>
                  </td>

                  <td style={{ maxWidth: '330px', fontSize: '12px' }}>
                    <div className="mono" style={{ fontSize: '11px', marginBottom: '4px' }}>
                      AllSides: <strong>{src.raters.allsides ? formatLeanLabel(src.raters.allsides as PoliticalLean) : '—'}</strong>{' '}
                      | AdFontes: <strong>{src.raters.adFontesBiasScore > 0 ? `+${src.raters.adFontesBiasScore}` : src.raters.adFontesBiasScore}</strong> (Rel {src.raters.adFontesRigorScore})
                    </div>
                    <div style={{ color: 'var(--ink-secondary)' }}>{src.raters.editorialAuditNote}</div>
                  </td>

                  <td>
                    <select
                      aria-label={`Override lean for ${src.name}`}
                      className="editorial-select"
                      style={{ fontSize: '12px', padding: '5px 8px', width: '145px' }}
                      value={customOverrides[src.id] || ''}
                      onChange={(e) => {
                        const val = e.target.value as PoliticalLean | '';
                        onOverrideChange(src.id, val === '' ? null : val);
                      }}
                    >
                      <option value="">Default ({formatLeanLabel(src.defaultLean)})</option>
                      <option value="left">Set: Left</option>
                      <option value="lean-left">Set: Lean Left</option>
                      <option value="center">Set: Center</option>
                      <option value="lean-right">Set: Lean Right</option>
                      <option value="right">Set: Right</option>
                    </select>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
};
