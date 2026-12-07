import express from 'express';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { NEWS_SOURCES } from '../shared/sources.js';
import {
  analyzeHeadlineAndText,
  clusterRawDispatches,
  RawDispatchInput,
} from '../shared/analyzer.js';
import { StoryCategory } from '../shared/types.js';
import { ParallaxDatabase } from './db.js';
import { parseRssOrAtomXml, runLivePollCycle } from './poller.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const AUTO_POLL_MINUTES = Number(process.env.PARALLAX_POLL_MINUTES || 15);

export function createApp(customDbPath?: string) {
  const db = new ParallaxDatabase(customDbPath);
  const app = express();

  app.use(express.json({ limit: '4mb' }));

  app.get('/api/health', (_req, res) => {
    const summary = db.getStatusSummary(AUTO_POLL_MINUTES);
    res.json({
      status: 'ok',
      editionDate: '2026-12-07',
      clusterCount: summary.persistedClustersCount,
      sourceCount: NEWS_SOURCES.length,
      poller: summary,
    });
  });

  app.get('/api/sources', (_req, res) => {
    res.json({ sources: NEWS_SOURCES });
  });

  app.get('/api/stories', (_req, res) => {
    res.json({ stories: db.getAllStories() });
  });

  app.delete('/api/stories/:id', (req, res) => {
    const deleted = db.deleteCluster(req.params.id);
    res.json({ deleted, stories: db.getAllStories() });
  });

  // RSS Feed Subscriptions & Poller Controls
  app.get('/api/feeds', (_req, res) => {
    res.json({
      feeds: db.getFeeds(),
      summary: db.getStatusSummary(AUTO_POLL_MINUTES),
    });
  });

  app.post('/api/feeds', (req, res) => {
    const { sourceId, name, feedUrl, category } = req.body ?? {};
    if (!name || !feedUrl) {
      res.status(400).json({ error: 'name and feedUrl are required' });
      return;
    }
    try {
      const created = db.addFeed({
        sourceId: String(sourceId || 'reuters'),
        name: String(name).trim(),
        feedUrl: String(feedUrl).trim(),
        category: (category as StoryCategory) || 'World',
      });
      res.status(201).json({
        feed: created,
        feeds: db.getFeeds(),
        summary: db.getStatusSummary(AUTO_POLL_MINUTES),
      });
    } catch (err) {
      res.status(400).json({
        error: err instanceof Error ? err.message : 'Unable to add RSS feed (check duplicate URL)',
      });
    }
  });

  app.patch('/api/feeds/:id', (req, res) => {
    const { enabled } = req.body ?? {};
    if (typeof enabled !== 'boolean') {
      res.status(400).json({ error: 'enabled boolean is required' });
      return;
    }
    db.toggleFeed(req.params.id, enabled);
    res.json({
      feeds: db.getFeeds(),
      summary: db.getStatusSummary(AUTO_POLL_MINUTES),
    });
  });

  app.delete('/api/feeds/:id', (req, res) => {
    db.deleteFeed(req.params.id);
    res.json({
      feeds: db.getFeeds(),
      summary: db.getStatusSummary(AUTO_POLL_MINUTES),
    });
  });

  app.post('/api/feeds/poll', async (req, res) => {
    const { feedId } = req.body ?? {};
    try {
      const report = await runLivePollCycle(
        db,
        typeof feedId === 'string' ? feedId : undefined
      );
      res.json({
        report,
        feeds: db.getFeeds(),
        stories: db.getAllStories(),
        summary: db.getStatusSummary(AUTO_POLL_MINUTES),
      });
    } catch (err) {
      res.status(500).json({
        error: err instanceof Error ? err.message : 'Poll cycle failed',
      });
    }
  });

  // Deterministic Headline & Excerpt Framing Auditor
  app.post('/api/analyze', (req, res) => {
    const { headline, excerpt, sourceHint } = req.body ?? {};
    if (typeof headline !== 'string' || !headline.trim()) {
      res.status(400).json({ error: 'headline is required' });
      return;
    }
    const result = analyzeHeadlineAndText(
      headline,
      typeof excerpt === 'string' ? excerpt : '',
      typeof sourceHint === 'string' ? sourceHint : ''
    );
    res.json({ result });
  });

  // Multi-Outlet Clustering & SQLite Persistence
  app.post('/api/cluster', (req, res) => {
    const { dispatches, publishToWire } = req.body ?? {};
    if (!Array.isArray(dispatches) || dispatches.length === 0) {
      res.status(400).json({ error: 'dispatches array is required' });
      return;
    }
    const clusters = clusterRawDispatches(dispatches as RawDispatchInput[]);
    if (publishToWire && clusters.length > 0) {
      db.insertRawDispatches(dispatches as RawDispatchInput[]);
      db.upsertStoryClusters(clusters);
    }
    res.json({
      clusters,
      stories: db.getAllStories(),
      totalWireStories: db.getAllStories().length,
    });
  });

  // Raw RSS 2.0 / Atom XML Ingestion & SQLite Persistence
  app.post('/api/ingest-rss', (req, res) => {
    const { xml, sourceOverride, category, publishToWire } = req.body ?? {};
    if (typeof xml !== 'string' || !xml.trim()) {
      res.status(400).json({ error: 'RSS or Atom XML payload is required' });
      return;
    }

    try {
      const dispatches = parseRssOrAtomXml(
        xml,
        typeof sourceOverride === 'string' ? sourceOverride : '',
        (category as StoryCategory) || 'World'
      );

      if (dispatches.length === 0) {
        res.status(400).json({ error: 'No valid <item> or <entry> headlines found in XML' });
        return;
      }

      const clusters = clusterRawDispatches(dispatches);
      if (publishToWire) {
        db.insertRawDispatches(dispatches);
        db.upsertStoryClusters(clusters);
      }

      res.json({
        parsedItemsCount: dispatches.length,
        clusters,
        stories: db.getAllStories(),
        totalWireStories: db.getAllStories().length,
      });
    } catch (err) {
      res.status(400).json({
        error: err instanceof Error ? err.message : 'Failed to parse XML feed',
      });
    }
  });

  if (process.env.NODE_ENV === 'production') {
    const distPath = path.resolve(__dirname, '../dist');
    app.use(express.static(distPath));
    app.get('/{*splat}', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  return { app, db };
}

const { app, db } = createApp();

const PORT = Number(process.env.PORT || 3001);
const HOST = process.env.NODE_ENV === 'production' ? '0.0.0.0' : '127.0.0.1';

if (process.env.VITEST !== 'true') {
  app.listen(PORT, HOST, () => {
    console.log(
      `Parallax Wire API & SQLite Engine (${db.dbPath}) listening on http://${HOST}:${PORT}`
    );
  });

  // Background scheduled RSS polling loop for open-internet deployments
  if (AUTO_POLL_MINUTES > 0) {
    setInterval(() => {
      runLivePollCycle(db).catch((err) => {
        console.error('Scheduled RSS poll cycle error:', err);
      });
    }, AUTO_POLL_MINUTES * 60 * 1000);
  }
}

export { app, db };
