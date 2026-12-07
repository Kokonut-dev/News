import React from 'react';
import { CoverageDistribution } from '../../shared/types';

interface Props {
  distribution: CoverageDistribution;
  compact?: boolean;
}

export const SpectrumBar: React.FC<Props> = ({ distribution, compact = false }) => {
  const { left, leanLeft, center, leanRight, right, total, leftWingPct, centerPct, rightWingPct } =
    distribution;

  const pct = (count: number) => (total > 0 ? (count / total) * 100 : 0);

  return (
    <div className="spectrum-block">
      <div
        className="spectrum-bar"
        role="img"
        aria-label={`Coverage split: ${leftWingPct}% Left-leaning, ${centerPct}% Center, ${rightWingPct}% Right-leaning across ${total} dispatches`}
      >
        {left > 0 && (
          <div
            className="seg-left"
            style={{ width: `${pct(left)}%` }}
            title={`Left: ${left}`}
          />
        )}
        {leanLeft > 0 && (
          <div
            className="seg-lean-left"
            style={{ width: `${pct(leanLeft)}%` }}
            title={`Lean Left: ${leanLeft}`}
          />
        )}
        {center > 0 && (
          <div
            className="seg-center"
            style={{ width: `${pct(center)}%` }}
            title={`Center: ${center}`}
          />
        )}
        {leanRight > 0 && (
          <div
            className="seg-lean-right"
            style={{ width: `${pct(leanRight)}%` }}
            title={`Lean Right: ${leanRight}`}
          />
        )}
        {right > 0 && (
          <div
            className="seg-right"
            style={{ width: `${pct(right)}%` }}
            title={`Right: ${right}`}
          />
        )}
      </div>

      <div className="spectrum-legend">
        <span>
          <strong style={{ color: 'var(--lean-left-strong)' }}>L {leftWingPct}%</strong>
          {!compact && ` (${left + leanLeft})`}
        </span>
        <span>
          <strong>C {centerPct}%</strong>
          {!compact && ` (${center})`}
        </span>
        <span>
          <strong style={{ color: 'var(--lean-right-strong)' }}>R {rightWingPct}%</strong>
          {!compact && ` (${leanRight + right})`}
        </span>
        <span style={{ color: 'var(--ink-muted)' }}>
          {total} {total === 1 ? 'outlet' : 'outlets'}
        </span>
      </div>
    </div>
  );
};
