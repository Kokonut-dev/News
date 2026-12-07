import React, { useEffect, useState } from 'react';
import {
  Plus,
  Layers,
  FileCode2,
  ArrowUpRight,
  Radio,
  RefreshCw,
  Trash2,
  Database,
} from 'lucide-react';
import {
  AnalyzedHeadlineResult,
  NewsSource,
  PollerStatusSummary,
  RssFeedSubscription,
  StoryCategory,
  StoryCluster,
} from '../../shared/types';
import {
  analyzeHeadlineAndText,
  clusterRawDispatches,
  computeCoverageDistribution,
  RawDispatchInput,
} from '../../shared/analyzer';
import { formatLeanLabel, formatRelativeUtc } from '../utils/labels';
import { parseRssXmlInBrowser } from '../utils/browserXml';
import { DEFAULT_RSS_FEEDS } from '../../shared/defaultFeeds';
import { SpectrumBar } from './SpectrumBar';

interface Props {
  sources: NewsSource[];
  runtimeMode?: 'server-sqlite' | 'github-pages-static';
  staticGeneratedAt?: string | null;
  onPublishClusters: (clusters: StoryCluster[], fullServerStories?: StoryCluster[]) => void;
  onOpenStory: (storyId: string) => void;
}

const SAMPLE_MULTI_OUTLET_BATCH: RawDispatchInput[] = [
  {
    sourceHint: 'reuters.com',
    headline:
      'UN global tax convention talks stall in New Delhi over multinational digital profit rules',
    excerpt:
      'Developing nations seek taxing rights over cross-border digital revenue while OECD finance ministries warn of double taxation.',
  },
  {
    sourceHint: 'theguardian.com',
    headline:
      'Rich countries block fair-share global tax treaty in New Delhi as corporate monopolies protect tax havens',
    excerpt:
      'Campaigners accuse Western capitals of austerity politics as Global South delegates push for UN digital tax reform.',
  },
  {
    sourceHint: 'wsj.com',
    headline: 'Opinion: The U.N.’s New Delhi Revenue Grab Targets American Exporters',
    excerpt:
      'Punitive cross-border tax bureaucrats want to rewrite OECD treaties and impose a global tax hike.',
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
      <title>Big Government Runaway Spending Keeps Inflation Sticky Ahead of Fed Payrolls Decision</title>
      <description>Washington bureaucrats continue deficit expansion while Fed officials weigh December rate pause.</description>
      <source>nationalreview.com</source>
      <link>https://www.nationalreview.com</link>
    </item>
  </channel>
</rss>`;

export const WireDeskStudio: React.FC<Props> = ({
  sources,
  runtimeMode = 'server-sqlite',
  staticGeneratedAt = null,
  onPublishClusters,
  onOpenStory,
}) => {
  // 1. Live RSS Poller & SQLite Subscriptions state
  const [feeds, setFeeds] = useState<RssFeedSubscription[]>([]);
  const [pollerSummary, setPollerSummary] = useState<PollerStatusSummary | null>(null);
  const [isPolling, setIsPolling] = useState<boolean>(false);
  const [pollerBanner, setPollerBanner] = useState<string>('');

  const [newFeedName, setNewFeedName] = useState<string>('');
  const [newFeedUrl, setNewFeedUrl] = useState<string>('');
  const [newFeedSourceId, setNewFeedSourceId] = useState<string>('reuters');
  const [newFeedCategory, setNewFeedCategory] = useState<StoryCategory>('World');

  // 2. Single headline lexical framing auditor
  const [singleSource, setSingleSource] = useState('wsj.com');
  const [singleHeadline, setSingleHeadline] = useState(
    'Opinion: Brussels Launches Another Punitive Tech Shakedown Against US Firms'
  );
  const [singleExcerpt, setSingleExcerpt] = useState(
    'European bureaucrats reach for a 3% revenue grab instead of restraining runaway spending.'
  );
  const [singleResult, setSingleResult] = useState<AnalyzedHeadlineResult>(() =>
    analyzeHeadlineAndText(
      'Opinion: Brussels Launches Another Punitive Tech Shakedown Against US Firms',
      'European bureaucrats reach for a 3% revenue grab instead of restraining runaway spending.',
      'wsj.com'
    )
  );

  // 3. Batch cluster & RSS XML ingestor
  const [mode, setMode] = useState<'dispatches' | 'rss'>('dispatches');
  const [batchItems, setBatchItems] = useState<RawDispatchInput[]>(SAMPLE_MULTI_OUTLET_BATCH);
  const [rssXml, setRssXml] = useState<string>(SAMPLE_RSS_XML);
  const [generatedClusters, setGeneratedClusters] = useState<StoryCluster[]>([]);
  const [statusMessage, setStatusMessage] = useState<string>('');

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch('/api/feeds');
        const ct = res.headers.get('content-type') || '';
        if (!cancelled && res.ok && ct.includes('application/json')) {
          const data = await res.json();
          setFeeds(data.feeds || []);
          setPollerSummary(data.summary || null);
          return;
        }
      } catch {
        // Static GitHub Pages fallback below
      }

      try {
        const staticRes = await fetch('./live-wire.json', { cache: 'no-store' });
        if (!cancelled && staticRes.ok) {
          const snap = await staticRes.json();
          if (Array.isArray(snap?.feeds)) {
            setFeeds(snap.feeds);
            return;
          }
        }
      } catch {
        // ignore
      }

      if (!cancelled) {
        setFeeds(
          DEFAULT_RSS_FEEDS.map((f) => ({
            ...f,
            lastPolledAt: staticGeneratedAt,
            lastStatus: 'never',
            lastError: null,
            itemsIngested: 0,
          }))
        );
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [staticGeneratedAt]);

  const handleTriggerPoll = async (feedId?: string) => {
    setIsPolling(true);
    setPollerBanner('');
    if (runtimeMode === 'github-pages-static') {
      try {
        const staticRes = await fetch(`./live-wire.json?t=${Date.now()}`, { cache: 'no-store' });
        if (staticRes.ok) {
          const snap = await staticRes.json();
          if (Array.isArray(snap?.feeds)) setFeeds(snap.feeds);
          if (Array.isArray(snap?.stories)) onPublishClusters([], snap.stories);
          setPollerBanner(
            `Reloaded latest GitHub Pages live-wire.json snapshot (generated ${
              snap.generatedAt ? formatRelativeUtc(snap.generatedAt) : 'recently'
            } from ${snap.feedsSucceeded || 0}/${snap.feedsAttempted || 28} live RSS feeds via GitHub Actions).`
          );
          return;
        }
      } catch {
        // ignore
      } finally {
        setIsPolling(false);
      }
      setPollerBanner(
        'Running on static GitHub Pages: live RSS feeds are polled every 30 minutes by GitHub Actions (.github/workflows/deploy-pages.yml).'
      );
      return;
    }

    try {
      const res = await fetch('/api/feeds/poll', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(feedId ? { feedId } : {}),
      });
      const data = await res.json();
      if (res.ok) {
        setFeeds(data.feeds || []);
        setPollerSummary(data.summary || null);
        if (Array.isArray(data.stories)) {
          onPublishClusters([], data.stories);
        }
        const r = data.report;
        setPollerBanner(
          `Poll complete: ${r.feedsAttempted} feed(s) checked · ${r.feedsSucceeded} live XML fetched (${r.newDispatchesStored} new dispatches persisted to SQLite) · ${r.feedsRestrictedOrFailed} blocked by sandbox firewall.`
        );
      }
    } catch (err) {
      setPollerBanner(err instanceof Error ? err.message : 'Live poll request failed');
    } finally {
      setIsPolling(false);
    }
  };

  const handleAddFeed = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newFeedName.trim() || !newFeedUrl.trim()) return;
    try {
      const res = await fetch('/api/feeds', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          sourceId: newFeedSourceId,
          name: newFeedName.trim(),
          feedUrl: newFeedUrl.trim(),
          category: newFeedCategory,
        }),
      });
      const data = await res.json();
      if (res.ok) {
        setFeeds(data.feeds || []);
        setPollerSummary(data.summary || null);
        setNewFeedName('');
        setNewFeedUrl('');
        setPollerBanner(`Added RSS subscription "${data.feed.name}" to SQLite database.`);
      } else {
        setPollerBanner(`Error: ${data.error}`);
      }
    } catch (err) {
      setPollerBanner(err instanceof Error ? err.message : 'Failed to add feed');
    }
  };

  const handleToggleFeed = async (id: string, enabled: boolean) => {
    const res = await fetch(`/api/feeds/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ enabled }),
    });
    if (res.ok) {
      const data = await res.json();
      setFeeds(data.feeds || []);
      setPollerSummary(data.summary || null);
    }
  };

  const handleDeleteFeed = async (id: string) => {
    const res = await fetch(`/api/feeds/${id}`, { method: 'DELETE' });
    if (res.ok) {
      const data = await res.json();
      setFeeds(data.feeds || []);
      setPollerSummary(data.summary || null);
    }
  };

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
      // Deterministic local fallback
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
            onPublishClusters(data.clusters, data.stories);
            setStatusMessage(
              `Persisted ${data.clusters.length} clustered dispatch(es) to SQLite and published to Front Wire.`
            );
          } else {
            setStatusMessage(
              `Previewed TF-IDF + Entity clustering → ${data.clusters.length} event cluster(s).`
            );
          }
          return;
        }
      } catch {
        // Local fallback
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
      if (runtimeMode === 'github-pages-static') {
        try {
          const parsedLocal = parseRssXmlInBrowser(rssXml);
          setGeneratedClusters(parsedLocal.clusters);
          if (publish) {
            onPublishClusters(parsedLocal.clusters);
            setStatusMessage(
              `Parsed ${parsedLocal.parsedItemsCount} RSS items client-side and saved ${parsedLocal.clusters.length} story cluster(s) to Front Wire.`
            );
          } else {
            setStatusMessage(
              `Previewed ${parsedLocal.parsedItemsCount} RSS items → ${parsedLocal.clusters.length} event cluster(s).`
            );
          }
        } catch (err) {
          setStatusMessage(err instanceof Error ? err.message : 'Invalid RSS XML');
        }
        return;
      }

      try {
        const resp = await fetch('/api/ingest-rss', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ xml: rssXml, publishToWire: publish }),
        });
        const ct = resp.headers.get('content-type') || '';
        if (!ct.includes('application/json')) {
          throw new Error('Static mode fallback');
        }
        const data = await resp.json();
        if (!resp.ok) {
          setStatusMessage(`RSS Error: ${data.error || 'Invalid XML'}`);
          return;
        }
        setGeneratedClusters(data.clusters);
        if (publish) {
          onPublishClusters(data.clusters, data.stories);
          setStatusMessage(
            `Parsed ${data.parsedItemsCount} RSS items, persisted to SQLite, and published ${data.clusters.length} story cluster(s) to Front Wire.`
          );
        } else {
          setStatusMessage(
            `Previewed ${data.parsedItemsCount} RSS items → ${data.clusters.length} event cluster(s).`
          );
        }
      } catch {
        try {
          const parsedLocal = parseRssXmlInBrowser(rssXml);
          setGeneratedClusters(parsedLocal.clusters);
          if (publish) {
            onPublishClusters(parsedLocal.clusters);
            setStatusMessage(
              `Parsed ${parsedLocal.parsedItemsCount} RSS items client-side and published ${parsedLocal.clusters.length} cluster(s) to Front Wire.`
            );
          }
        } catch (xmlErr) {
          setStatusMessage(xmlErr instanceof Error ? xmlErr.message : 'RSS parse request failed');
        }
      }
    }
  };

  return (
    <div style={{ padding: '24px 0 64px' }}>
      {/* Top Full-Width Panel: SQLite Persistence & Live URL RSS Poller */}
      <section className="dossier-header" style={{ marginBottom: '24px' }}>
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'flex-start',
            flexWrap: 'wrap',
            gap: '16px',
          }}
        >
          <div>
            <div className="mono" style={{ fontSize: '11.5px', color: 'var(--ink-muted)' }}>
              LIVE WIRE PIPELINE · SQLITE WAL PERSISTENCE · BACKGROUND RSS DAEMON
            </div>
            <h1 className="dossier-title" style={{ fontSize: '27px', margin: '6px 0 8px' }}>
              Live RSS Subscription Registry & Ingestion Engine
            </h1>
            <p className="dossier-subhead" style={{ marginBottom: 0 }}>
              Configured with <strong>{feeds.length} cross-spectrum RSS/Atom feeds</strong> stored in{' '}
              <code>data/parallax.sqlite</code>. Polls automatically every{' '}
              {pollerSummary?.autoPollMinutes || 15} minutes (or on demand below), deduplicates
              dispatches by hash, and clusters events via hybrid TF-IDF cosine + proper-entity overlap.
            </p>
          </div>

          <div style={{ display: 'flex', gap: '10px', alignItems: 'center', flexWrap: 'wrap' }}>
            {pollerSummary && (
              <span
                className="mono"
                style={{
                  fontSize: '11.5px',
                  padding: '6px 10px',
                  background: 'var(--bg-subtle)',
                  border: '1px solid var(--rule-hairline)',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '6px',
                }}
              >
                <Database size={13} />
                {pollerSummary.databasePath}: {pollerSummary.persistedClustersCount} clusters ·{' '}
                {pollerSummary.persistedDispatchesCount} raw dispatches
              </span>
            )}

            <button
              type="button"
              className="btn-editorial-solid"
              disabled={isPolling}
              onClick={() => handleTriggerPoll()}
            >
              <RefreshCw size={13} />
              {isPolling ? 'Polling Enabled Feeds...' : 'Poll All Enabled RSS Feeds Now'}
            </button>
          </div>
        </div>

        {pollerBanner && (
          <div
            className="mono"
            style={{
              marginTop: '14px',
              padding: '10px 12px',
              fontSize: '12px',
              background: 'var(--bg-subtle)',
              borderLeft: '3px solid var(--ink-primary)',
            }}
          >
            {pollerBanner}
          </div>
        )}

        {/* Add Custom RSS Subscription URL Form */}
        <form
          onSubmit={handleAddFeed}
          style={{
            marginTop: '18px',
            paddingTop: '16px',
            borderTop: '1px solid var(--rule-hairline)',
            display: 'grid',
            gridTemplateColumns: '1.2fr 1.6fr 1fr 0.9fr auto',
            gap: '10px',
            alignItems: 'end',
          }}
        >
          <div>
            <label className="form-label" htmlFor="new-feed-name">
              Feed Label
            </label>
            <input
              id="new-feed-name"
              className="editorial-input"
              placeholder="e.g., Reuters World RSS"
              value={newFeedName}
              onChange={(e) => setNewFeedName(e.target.value)}
            />
          </div>
          <div>
            <label className="form-label" htmlFor="new-feed-url">
              Live RSS / Atom URL
            </label>
            <input
              id="new-feed-url"
              className="editorial-input"
              placeholder="https://example.com/feed.xml"
              value={newFeedUrl}
              onChange={(e) => setNewFeedUrl(e.target.value)}
            />
          </div>
          <div>
            <label className="form-label" htmlFor="new-feed-source">
              Mapped Outlet
            </label>
            <select
              id="new-feed-source"
              className="editorial-select"
              value={newFeedSourceId}
              onChange={(e) => setNewFeedSourceId(e.target.value)}
            >
              {sources.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name} ({formatLeanLabel(s.defaultLean)})
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="form-label" htmlFor="new-feed-cat">
              Default Desk
            </label>
            <select
              id="new-feed-cat"
              className="editorial-select"
              value={newFeedCategory}
              onChange={(e) => setNewFeedCategory(e.target.value as StoryCategory)}
            >
              <option value="World">World</option>
              <option value="Policy & Law">Policy & Law</option>
              <option value="Economy & Trade">Economy & Trade</option>
              <option value="Tech & Security">Tech & Security</option>
              <option value="Climate & Health">Climate & Health</option>
            </select>
          </div>
          <button type="submit" className="btn-editorial">
            <Plus size={13} /> Add RSS URL
          </button>
        </form>

        {/* Scrollable Feed Registry Table */}
        {feeds.length > 0 && (
          <div
            style={{
              marginTop: '16px',
              maxHeight: '260px',
              overflowY: 'auto',
              border: '1px solid var(--rule-hairline)',
            }}
          >
            <table className="editorial-table">
              <thead>
                <tr>
                  <th>Active</th>
                  <th>Feed Name</th>
                  <th>RSS / Atom Endpoint</th>
                  <th>Desk</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {feeds.map((f) => (
                  <tr key={f.id}>
                    <td>
                      <input
                        type="checkbox"
                        checked={f.enabled}
                        aria-label={`Enable ${f.name}`}
                        onChange={(e) => handleToggleFeed(f.id, e.target.checked)}
                      />
                    </td>
                    <td style={{ fontWeight: 600 }}>{f.name}</td>
                    <td
                      className="mono"
                      style={{
                        fontSize: '11px',
                        color: 'var(--ink-muted)',
                        maxWidth: '280px',
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                        whiteSpace: 'nowrap',
                      }}
                      title={f.feedUrl}
                    >
                      {f.feedUrl}
                    </td>
                    <td className="mono" style={{ fontSize: '11.5px' }}>
                      {f.category}
                    </td>
                    <td className="mono" style={{ fontSize: '11px' }}>
                      {f.lastStatus === 'ok' && (
                        <span style={{ color: 'var(--ink-verified)' }}>
                          OK (+{f.itemsIngested}) ·{' '}
                          {f.lastPolledAt ? formatRelativeUtc(f.lastPolledAt) : ''}
                        </span>
                      )}
                      {f.lastStatus === 'never' && (
                        <span style={{ color: 'var(--ink-muted)' }}>Ready (Scheduled)</span>
                      )}
                      {f.lastStatus === 'network-restricted' && (
                        <span style={{ color: 'var(--ink-caution)' }} title={f.lastError || ''}>
                          Sandbox Firewall Restricted
                        </span>
                      )}
                      {f.lastStatus === 'error' && (
                        <span style={{ color: 'var(--lean-right-strong)' }} title={f.lastError || ''}>
                          {f.lastError || 'Feed Error'}
                        </span>
                      )}
                    </td>
                    <td>
                      <div style={{ display: 'flex', gap: '6px' }}>
                        <button
                          type="button"
                          className="btn-editorial"
                          style={{ padding: '3px 7px', fontSize: '11px' }}
                          disabled={isPolling}
                          onClick={() => handleTriggerPoll(f.id)}
                        >
                          <Radio size={11} /> Poll
                        </button>
                        <button
                          type="button"
                          className="btn-editorial"
                          style={{ padding: '3px 7px', fontSize: '11px' }}
                          onClick={() => handleDeleteFeed(f.id)}
                          aria-label={`Remove ${f.name}`}
                        >
                          <Trash2 size={11} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <div className="studio-grid" style={{ padding: 0 }}>
        {/* Left Column: Deterministic Lexical & Desk Framing Inspector */}
        <section className="panel-box">
          <h2 className="panel-heading">
            <span>Deterministic Headline & Lexical Framing Auditor</span>
            <span>55+ LEXICON RULES</span>
          </h2>
          <p style={{ fontSize: '13px', color: 'var(--ink-secondary)', marginTop: 0 }}>
            Test any headline and lead paragraph to inspect how outlet provenance, News-vs-Opinion
            desk detection, and loaded partisan vocabulary shift an article’s framing score.
          </p>

          <form
            onSubmit={handleRunSingleAudit}
            style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}
          >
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
                {singleResult.axisScore > 0
                  ? `+${singleResult.axisScore}`
                  : singleResult.axisScore}
                )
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

        {/* Right Column: Direct Dispatch & XML Ingestion into SQLite */}
        <section className="panel-box">
          <h2 className="panel-heading">
            <span>Direct Multi-Outlet & RSS XML Ingest → SQLite</span>
            <Layers size={14} />
          </h2>
          <p style={{ fontSize: '13px', color: 'var(--ink-secondary)', marginTop: 0 }}>
            Paste raw RSS 2.0 / Atom XML or multi-outlet dispatches. Clusters via hybrid TF-IDF
            cosine + entity matching, computes corroborated entities and camp omissions, and saves
            permanently to SQLite.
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
              Raw RSS / Atom XML Payload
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
              Preview TF-IDF Clustering
            </button>
            <button
              type="button"
              className="btn-editorial-solid"
              onClick={() => handleClusterAndPublish(true)}
            >
              Persist to SQLite & Publish to Wire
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
            <div
              style={{
                marginTop: '16px',
                display: 'flex',
                flexDirection: 'column',
                gap: '12px',
              }}
            >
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
                    {c.wireCode} · {c.category.toUpperCase()} · {c.articles.length} MERGED SOURCES
                  </div>
                  <div
                    className="serif"
                    style={{ fontWeight: 700, fontSize: '16px', margin: '4px 0 8px' }}
                  >
                    {c.neutralHeadline}
                  </div>
                  <SpectrumBar distribution={computeCoverageDistribution(c.articles)} compact />
                  {statusMessage.includes('Persisted') || statusMessage.includes('Published') ? (
                    <div style={{ marginTop: '10px' }}>
                      <button
                        type="button"
                        className="btn-editorial"
                        onClick={() => onOpenStory(c.id)}
                      >
                        Open Persisted Dossier <ArrowUpRight size={12} />
                      </button>
                    </div>
                  ) : null}
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
};
