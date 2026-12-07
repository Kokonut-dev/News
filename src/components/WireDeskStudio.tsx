import React, { useState } from 'react';
import { Plus, Layers, FileCode2, ArrowUpRight } from 'lucide-react';
import {
  AnalyzedHeadlineResult,
  StoryCluster,
} from '../../shared/types';
import {
  analyzeHeadlineAndText,
  clusterRawDispatches,
  RawDispatchInput,
} from '../../shared/analyzer';
import { formatLeanLabel } from '../utils/labels';
import { SpectrumBar } from './SpectrumBar';
import { computeCoverageDistribution } from '../../shared/analyzer';

interface Props {
  onPublishClusters: (clusters: StoryCluster[]) => void;
  onOpenStory: (storyId: string) => void;
}

const SAMPLE_MULTI_OUTLET_BATCH: RawDispatchInput[] = [
  {
    sourceHint: 'reuters.com',
    headline: 'UN global tax convention talks stall in New Delhi over multinational digital profit rules',
    excerpt: 'Developing nations seek taxing rights over cross-border digital revenue while OECD finance ministries warn of double taxation.',
  },
  {
    sourceHint: 'theguardian.com',
    headline: 'Rich countries block fair-share global tax treaty as corporate monopolies protect tax havens',
    excerpt: 'Campaigners accuse Western capitals of austerity politics as developing countries push for UN tax reform.',
  },
  {
    sourceHint: 'wsj.com',
    headline: 'Opinion: The U.N.’s Global Revenue Grab Targets American Exporters',
    excerpt: 'Punitive cross-border tax bureaucrats want to rewrite OECD treaties and punish innovation.',
  },
];

const SAMPLE_RSS_XML = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0">
  <channel>
    <title>Cross-Wire Sample Dispatch Feed</title>
    <item>
      <title>Federal Reserve weighs December rate hold as payroll growth cools</title>
      <description>Reuters — Central bank officials examine labor market softening ahead of final 2026 policy meeting.</description>
      <source>reuters.com</source>
      <link>https://www.reuters.com</link>
    </item>
    <item>
      <title>Wall Street Oligarchs Cheer High Rates While Working Families Face Austerity</title>
      <description>Opinion: Corporate super-profits surge even as payroll growth slows across manufacturing.</description>
      <source>jacobin.com</source>
      <link>https://jacobin.com</link>
    </item>
    <item>
      <title>Big Government Spending Keeps Inflation Sticky Ahead of Fed Payrolls Decision</title>
      <description>Washington bureaucrats continue deficit expansion while Fed officials weigh December rate pause.</description>
      <source>nationalreview.com</source>
      <link>https://www.nationalreview.com</link>
    </item>
  </channel>
</rss>`;

export const WireDeskStudio: React.FC<Props> = ({ onPublishClusters, onOpenStory }) => {
  // Single headline lexical framing auditor
  const [singleSource, setSingleSource] = useState('wsj.com');
  const [singleHeadline, setSingleHeadline] = useState(
    'Opinion: Brussels Launches Another Punitive Tech Shakedown Against US Firms'
  );
  const [singleExcerpt, setSingleExcerpt] = useState(
    'European bureaucrats reach for a 3% revenue grab instead of restraining spending.'
  );
  const [singleResult, setSingleResult] = useState<AnalyzedHeadlineResult>(() =>
    analyzeHeadlineAndText(
      'Opinion: Brussels Launches Another Punitive Tech Shakedown Against US Firms',
      'European bureaucrats reach for a 3% revenue grab instead of restraining spending.',
      'wsj.com'
    )
  );

  // Batch cluster & RSS XML ingestor
  const [mode, setMode] = useState<'dispatches' | 'rss'>('dispatches');
  const [batchItems, setBatchItems] = useState<RawDispatchInput[]>(SAMPLE_MULTI_OUTLET_BATCH);
  const [rssXml, setRssXml] = useState<string>(SAMPLE_RSS_XML);
  const [generatedClusters, setGeneratedClusters] = useState<StoryCluster[]>([]);
  const [statusMessage, setStatusMessage] = useState<string>('');

  const handleRunSingleAudit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const resp = await fetch('/api/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          headline: singleHeadline,
          excerpt: singleExcerpt,
          sourceHint: singleSource,
        }),
      });
      if (resp.ok) {
        const data = await resp.json();
        setSingleResult(data.result);
        return;
      }
    } catch {
      // Deterministic local fallback if offline
    }
    setSingleResult(analyzeHeadlineAndText(singleHeadline, singleExcerpt, singleSource));
  };

  const handleClusterAndPublish = async (publish: boolean) => {
    setStatusMessage('');
    if (mode === 'dispatches') {
      try {
        const resp = await fetch('/api/cluster', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ dispatches: batchItems, publishToWire: publish }),
        });
        if (resp.ok) {
          const data = await resp.json();
          setGeneratedClusters(data.clusters);
          if (publish) {
            onPublishClusters(data.clusters);
            setStatusMessage(
              `Published ${data.clusters.length} clustered dispatch(es) to the Front Wire.`
            );
          }
          return;
        }
      } catch {
        // Fallback to shared deterministic engine
      }
      const localClusters = clusterRawDispatches(batchItems);
      setGeneratedClusters(localClusters);
      if (publish) {
        onPublishClusters(localClusters);
        setStatusMessage(
          `Published ${localClusters.length} clustered dispatch(es) to the Front Wire.`
        );
      }
    } else {
      try {
        const resp = await fetch('/api/ingest-rss', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ xml: rssXml, publishToWire: publish }),
        });
        const data = await resp.json();
        if (!resp.ok) {
          setStatusMessage(`RSS Error: ${data.error || 'Invalid XML'}`);
          return;
        }
        setGeneratedClusters(data.clusters);
        if (publish) {
          onPublishClusters(data.clusters);
          setStatusMessage(
            `Parsed ${data.parsedItemsCount} RSS items into ${data.clusters.length} story cluster(s) on the Front Wire.`
          );
        } else {
          setStatusMessage(
            `Previewed ${data.parsedItemsCount} RSS items → ${data.clusters.length} event cluster(s).`
          );
        }
      } catch (err) {
        setStatusMessage(err instanceof Error ? err.message : 'RSS parse request failed');
      }
    }
  };

  return (
    <div className="studio-grid">
      {/* Left Column: Deterministic Lexical & Desk Framing Inspector */}
      <section className="panel-box">
        <h2 className="panel-heading">
          <span>1. Deterministic Headline & Lexical Framing Auditor</span>
          <span>TRANSPARENT RULES</span>
        </h2>
        <p style={{ fontSize: '13px', color: 'var(--ink-secondary)', marginTop: 0 }}>
          No black-box scoring. Test any headline and excerpt to inspect how outlet provenance,
          News-vs-Opinion desk markers, and loaded vocabulary shift an article’s framing score.
        </p>

        <form onSubmit={handleRunSingleAudit} style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
          <div>
            <label className="form-label" htmlFor="src-hint">
              Source Domain or Name
            </label>
            <input
              id="src-hint"
              className="editorial-input"
              value={singleSource}
              onChange={(e) => setSingleSource(e.target.value)}
              placeholder="e.g., wsj.com, theguardian.com, reuters.com"
            />
          </div>

          <div>
            <label className="form-label" htmlFor="hl-input">
              Article Headline
            </label>
            <input
              id="hl-input"
              className="editorial-input"
              value={singleHeadline}
              onChange={(e) => setSingleHeadline(e.target.value)}
            />
          </div>

          <div>
            <label className="form-label" htmlFor="ex-input">
              Lead Paragraph / Excerpt
            </label>
            <textarea
              id="ex-input"
              className="editorial-textarea"
              rows={3}
              value={singleExcerpt}
              onChange={(e) => setSingleExcerpt(e.target.value)}
            />
          </div>

          <div>
            <button type="submit" className="btn-editorial-solid">
              Audit Article Framing
            </button>
          </div>
        </form>

        {/* Audit Output Card */}
        <div
          style={{
            marginTop: '20px',
            padding: '16px',
            background: 'var(--bg-subtle)',
            border: '1px solid var(--rule-medium)',
          }}
        >
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              marginBottom: '10px',
              flexWrap: 'wrap',
              gap: '8px',
            }}
          >
            <strong className="mono" style={{ fontSize: '12px' }}>
              {singleResult.detectedSourceName} · {singleResult.inferredDesk.toUpperCase()} DESK
            </strong>
            <span className={`lean-pill ${singleResult.inferredLean}`}>
              {formatLeanLabel(singleResult.inferredLean)} (Axis{' '}
              {singleResult.axisScore > 0 ? `+${singleResult.axisScore}` : singleResult.axisScore})
            </span>
          </div>

          <div className="mono" style={{ fontSize: '12px', marginBottom: '10px' }}>
            Estimated Article Rigor: <strong>{singleResult.rigorEstimate}/100</strong>
          </div>

          {singleResult.loadedTermsFound.length > 0 ? (
            <div>
              <div className="form-label">Flagged Loaded Phrases & Neutral Wire Replacements</div>
              <table className="editorial-table" style={{ background: 'var(--bg-sheet)' }}>
                <thead>
                  <tr>
                    <th>Detected Phrase</th>
                    <th>Signal</th>
                    <th>Wire-Neutral Alternative</th>
                  </tr>
                </thead>
                <tbody>
                  {singleResult.loadedTermsFound.map((lt, idx) => (
                    <tr key={idx}>
                      <td className="mono">“{lt.term}”</td>
                      <td className="mono">{lt.leanSignal.toUpperCase()}</td>
                      <td>{lt.neutralAlternative}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div style={{ fontSize: '12.5px', color: 'var(--ink-verified)' }}>
              Zero loaded partisan phrases triggered in lexicon table.
            </div>
          )}
        </div>
      </section>

      {/* Right Column: Multi-Source Clustering & RSS XML Ingest */}
      <section className="panel-box">
        <h2 className="panel-heading">
          <span>2. Multi-Outlet Event Clusterer & RSS XML Ingest</span>
          <Layers size={14} />
        </h2>
        <p style={{ fontSize: '13px', color: 'var(--ink-secondary)', marginTop: 0 }}>
          Feed raw dispatches or standard RSS 2.0 / Atom XML. The engine tokenizes headlines,
          computes Jaccard similarity to merge reports about the same event, selects the highest-rigor
          wire anchor, and publishes directly to the Front Wire.
        </p>

        <div style={{ display: 'flex', gap: '8px', marginBottom: '14px' }}>
          <button
            type="button"
            className={`desk-chip ${mode === 'dispatches' ? 'active' : ''}`}
            onClick={() => setMode('dispatches')}
          >
            Multi-Outlet Dispatch Builder
          </button>
          <button
            type="button"
            className={`desk-chip ${mode === 'rss' ? 'active' : ''}`}
            onClick={() => setMode('rss')}
          >
            <FileCode2 size={12} style={{ verticalAlign: 'middle', marginRight: '4px' }} />
            Raw RSS / Atom XML Feed
          </button>
        </div>

        {mode === 'dispatches' ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            {batchItems.map((item, idx) => (
              <div
                key={idx}
                style={{
                  padding: '10px',
                  background: 'var(--bg-paper)',
                  border: '1px solid var(--rule-hairline)',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '6px',
                }}
              >
                <div style={{ display: 'flex', gap: '8px' }}>
                  <input
                    className="editorial-input"
                    style={{ width: '160px', padding: '5px 8px', fontSize: '12px' }}
                    value={item.sourceHint}
                    placeholder="Source domain"
                    onChange={(e) => {
                      const next = [...batchItems];
                      next[idx] = { ...next[idx], sourceHint: e.target.value };
                      setBatchItems(next);
                    }}
                  />
                  <input
                    className="editorial-input"
                    style={{ flex: 1, padding: '5px 8px', fontSize: '12.5px' }}
                    value={item.headline}
                    placeholder="Headline"
                    onChange={(e) => {
                      const next = [...batchItems];
                      next[idx] = { ...next[idx], headline: e.target.value };
                      setBatchItems(next);
                    }}
                  />
                </div>
                <input
                  className="editorial-input"
                  style={{ padding: '5px 8px', fontSize: '12px' }}
                  value={item.excerpt || ''}
                  placeholder="Optional lead sentence..."
                  onChange={(e) => {
                    const next = [...batchItems];
                    next[idx] = { ...next[idx], excerpt: e.target.value };
                    setBatchItems(next);
                  }}
                />
              </div>
            ))}

            <div>
              <button
                type="button"
                className="btn-editorial"
                onClick={() =>
                  setBatchItems([
                    ...batchItems,
                    { sourceHint: 'apnews.com', headline: '', excerpt: '' },
                  ])
                }
              >
                <Plus size={13} /> Add Another Outlet Dispatch
              </button>
            </div>
          </div>
        ) : (
          <div>
            <label className="form-label" htmlFor="rss-xml-box">
              RSS 2.0 or Atom XML Payload
            </label>
            <textarea
              id="rss-xml-box"
              className="editorial-textarea mono"
              style={{ fontSize: '11.5px' }}
              rows={11}
              value={rssXml}
              onChange={(e) => setRssXml(e.target.value)}
            />
          </div>
        )}

        <div style={{ display: 'flex', gap: '10px', marginTop: '14px', flexWrap: 'wrap' }}>
          <button
            type="button"
            className="btn-editorial"
            onClick={() => handleClusterAndPublish(false)}
          >
            Preview Event Clustering
          </button>
          <button
            type="button"
            className="btn-editorial-solid"
            onClick={() => handleClusterAndPublish(true)}
          >
            Cluster & Publish to Front Wire
          </button>
        </div>

        {statusMessage && (
          <div
            className="mono"
            style={{
              marginTop: '12px',
              padding: '8px 10px',
              fontSize: '12px',
              background: 'var(--tint-verified)',
              color: 'var(--ink-verified)',
              border: '1px solid var(--ink-verified)',
            }}
          >
            {statusMessage}
          </div>
        )}

        {generatedClusters.length > 0 && (
          <div style={{ marginTop: '16px', display: 'flex', flexDirection: 'column', gap: '12px' }}>
            <div className="form-label">
              Clustered Output ({generatedClusters.length}{' '}
              {generatedClusters.length === 1 ? 'Event' : 'Events'})
            </div>
            {generatedClusters.map((c) => (
              <div
                key={c.id}
                style={{
                  padding: '12px',
                  background: 'var(--bg-subtle)',
                  border: '1px solid var(--rule-medium)',
                }}
              >
                <div className="mono" style={{ fontSize: '11px', color: 'var(--ink-muted)' }}>
                  {c.wireCode} · {c.articles.length} MERGED SOURCES
                </div>
                <div className="serif" style={{ fontWeight: 700, fontSize: '16px', margin: '4px 0 8px' }}>
                  {c.neutralHeadline}
                </div>
                <SpectrumBar distribution={computeCoverageDistribution(c.articles)} compact />
                {statusMessage.includes('Published') || statusMessage.includes('Parsed') ? (
                  <div style={{ marginTop: '10px' }}>
                    <button
                      type="button"
                      className="btn-editorial"
                      onClick={() => onOpenStory(c.id)}
                    >
                      Open Ingested Dossier <ArrowUpRight size={12} />
                    </button>
                  </div>
                ) : null}
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
};
