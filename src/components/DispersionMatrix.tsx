import React, { useState } from 'react';
import { NewsSource, PoliticalLean, StoryArticle } from '../../shared/types';
import { resolveEffectiveLean } from '../../shared/analyzer';
import { formatLeanLabel } from '../utils/labels';

interface Props {
  articles: StoryArticle[];
  sourcesMap: Record<string, NewsSource>;
  customOverrides: Record<string, PoliticalLean>;
}

export const DispersionMatrix: React.FC<Props> = ({
  articles,
  sourcesMap,
  customOverrides,
}) => {
  const [hoveredId, setHoveredId] = useState<string | null>(null);

  const width = 460;
  const height = 250;
  const padLeft = 44;
  const padRight = 22;
  const padTop = 22;
  const padBottom = 34;

  const plotW = width - padLeft - padRight;
  const plotH = height - padTop - padBottom;

  // x: -100 (Left) to +100 (Right)
  const mapX = (axis: number) => padLeft + ((axis + 100) / 200) * plotW;
  // y: 40 (Advocacy/Opinion) to 100 (Primary Wire Rigor)
  const mapY = (rigor: number) => {
    const clamped = Math.max(45, Math.min(100, rigor));
    return padTop + ((100 - clamped) / 55) * plotH;
  };

  const colorForLean = (lean: PoliticalLean) => {
    switch (lean) {
      case 'left':
        return 'var(--lean-left-strong)';
      case 'lean-left':
        return 'var(--lean-left-soft)';
      case 'center':
        return 'var(--lean-center)';
      case 'lean-right':
        return 'var(--lean-right-soft)';
      case 'right':
        return 'var(--lean-right-strong)';
    }
  };

  const hoveredArticle = articles.find((a) => a.id === hoveredId) || articles[0];
  const hoveredSource = hoveredArticle ? sourcesMap[hoveredArticle.sourceId] : undefined;

  return (
    <div>
      <div className="scatter-frame">
        <svg
          viewBox={`0 0 ${width} ${height}`}
          style={{ width: '100%', height: 'auto', display: 'block' }}
          role="img"
          aria-label="Two-dimensional plot comparing political framing axis against reporting rigor"
        >
          {/* Horizontal rigor guide lines */}
          {[90, 75, 60].map((rigorVal) => {
            const y = mapY(rigorVal);
            return (
              <g key={rigorVal}>
                <line
                  x1={padLeft}
                  y1={y}
                  x2={width - padRight}
                  y2={y}
                  stroke="var(--rule-hairline)"
                  strokeDasharray="3 3"
                />
                <text
                  x={padLeft - 6}
                  y={y + 3}
                  textAnchor="end"
                  fontSize="9.5"
                  fontFamily="var(--font-mono)"
                  fill="var(--ink-muted)"
                >
                  {rigorVal}
                </text>
              </g>
            );
          })}

          {/* Vertical Center Axis */}
          <line
            x1={mapX(0)}
            y1={padTop}
            x2={mapX(0)}
            y2={height - padBottom}
            stroke="var(--rule-medium)"
          />
          <line
            x1={mapX(-50)}
            y1={padTop}
            x2={mapX(-50)}
            y2={height - padBottom}
            stroke="var(--rule-hairline)"
            strokeDasharray="2 3"
          />
          <line
            x1={mapX(50)}
            y1={padTop}
            x2={mapX(50)}
            y2={height - padBottom}
            stroke="var(--rule-hairline)"
            strokeDasharray="2 3"
          />

          {/* Outer Plot Box */}
          <rect
            x={padLeft}
            y={padTop}
            width={plotW}
            height={plotH}
            fill="none"
            stroke="var(--rule-medium)"
          />

          {/* Axis Labels */}
          <text
            x={padLeft}
            y={height - 10}
            fontSize="9.5"
            fontFamily="var(--font-mono)"
            fill="var(--lean-left-strong)"
          >
            ← LEFT FRAMING
          </text>
          <text
            x={mapX(0)}
            y={height - 10}
            textAnchor="middle"
            fontSize="9.5"
            fontFamily="var(--font-mono)"
            fill="var(--ink-muted)"
          >
            CENTER
          </text>
          <text
            x={width - padRight}
            y={height - 10}
            textAnchor="end"
            fontSize="9.5"
            fontFamily="var(--font-mono)"
            fill="var(--lean-right-strong)"
          >
            RIGHT FRAMING →
          </text>

          <text
            x={padLeft + 4}
            y={padTop + 11}
            fontSize="9"
            fontFamily="var(--font-mono)"
            fill="var(--ink-muted)"
          >
            ↑ PRIMARY SOURCING / WIRE RIGOR
          </text>
          <text
            x={padLeft + 4}
            y={height - padBottom - 5}
            fontSize="9"
            fontFamily="var(--font-mono)"
            fill="var(--ink-muted)"
          >
            ↓ OPINION / ADVOCACY SPIN
          </text>

          {/* Points */}
          {articles.map((art) => {
            const src = sourcesMap[art.sourceId];
            const effLean = resolveEffectiveLean(art, customOverrides, sourcesMap);
            const cx = mapX(art.articleAxisScore);
            const cy = mapY(art.articleRigorScore);
            const isSelected = hoveredArticle?.id === art.id;

            return (
              <g
                key={art.id}
                style={{ cursor: 'pointer' }}
                onMouseEnter={() => setHoveredId(art.id)}
                onClick={() => setHoveredId(art.id)}
              >
                {isSelected && (
                  <circle
                    cx={cx}
                    cy={cy}
                    r={11}
                    fill="none"
                    stroke="var(--ink-primary)"
                    strokeWidth="1.2"
                  />
                )}
                {art.deskType === 'opinion' ? (
                  <rect
                    x={cx - 5.5}
                    y={cy - 5.5}
                    width={11}
                    height={11}
                    fill={colorForLean(effLean)}
                    stroke="var(--bg-sheet)"
                    strokeWidth="1.5"
                  />
                ) : (
                  <circle
                    cx={cx}
                    cy={cy}
                    r={6}
                    fill={colorForLean(effLean)}
                    stroke="var(--bg-sheet)"
                    strokeWidth="1.5"
                  />
                )}
                <text
                  x={cx}
                  y={cy - 9}
                  textAnchor="middle"
                  fontSize="9.5"
                  fontWeight="700"
                  fontFamily="var(--font-mono)"
                  fill="var(--ink-primary)"
                >
                  {src?.shortCode || 'SRC'}
                </text>
              </g>
            );
          })}
        </svg>
      </div>

      {hoveredArticle && (
        <div
          style={{
            marginTop: '10px',
            padding: '10px 12px',
            background: 'var(--bg-subtle)',
            border: '1px solid var(--rule-hairline)',
            fontSize: '12.5px',
          }}
        >
          <div
            className="mono"
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              fontSize: '11px',
              marginBottom: '4px',
            }}
          >
            <strong>
              {hoveredSource?.name || hoveredArticle.sourceId} ·{' '}
              {hoveredArticle.deskType.toUpperCase()} DESK
            </strong>
            <span>
              Lean: {formatLeanLabel(resolveEffectiveLean(hoveredArticle, customOverrides, sourcesMap))} (
              {hoveredArticle.articleAxisScore > 0 ? '+' : ''}
              {hoveredArticle.articleAxisScore}) · Rigor: {hoveredArticle.articleRigorScore}/100
            </span>
          </div>
          <div style={{ color: 'var(--ink-secondary)' }}>“{hoveredArticle.headline}”</div>
          <div style={{ fontSize: '11.5px', color: 'var(--ink-muted)', marginTop: '3px' }}>
            ● Circle = News / Analysis Desk &nbsp;|&nbsp; ■ Square = Opinion / Editorial Desk
          </div>
        </div>
      )}
    </div>
  );
};
