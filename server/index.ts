import express from 'express';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { XMLParser } from 'fast-xml-parser';
import { NEWS_SOURCES } from '../shared/sources.js';
import { INITIAL_STORY_CLUSTERS } from '../shared/stories.js';
import {
  analyzeHeadlineAndText,
  clusterRawDispatches,
  RawDispatchInput,
} from '../shared/analyzer.js';
import { StoryCluster } from '../shared/types.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const app = express();

app.use(express.json({ limit: '2mb' }));

// In-memory store initialized with verified December 2026 cross-spectrum dispatches
let storyStore: StoryCluster[] = [...INITIAL_STORY_CLUSTERS];

app.get('/api/health', (_req, res) => {
  res.json({
    status: 'ok',
    editionDate: '2026-12-07',
    clusterCount: storyStore.length,
    sourceCount: NEWS_SOURCES.length,
  });
});

app.get('/api/sources', (_req, res) => {
  res.json({ sources: NEWS_SOURCES });
});

app.get('/api/stories', (_req, res) => {
  res.json({ stories: storyStore });
});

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

app.post('/api/cluster', (req, res) => {
  const { dispatches, publishToWire } = req.body ?? {};
  if (!Array.isArray(dispatches) || dispatches.length === 0) {
    res.status(400).json({ error: 'dispatches array is required' });
    return;
  }
  const clusters = clusterRawDispatches(dispatches as RawDispatchInput[]);
  if (publishToWire && clusters.length > 0) {
    storyStore = [...clusters, ...storyStore];
  }
  res.json({ clusters, totalWireStories: storyStore.length });
});

app.post('/api/ingest-rss', (req, res) => {
  const { xml, sourceOverride, publishToWire } = req.body ?? {};
  if (typeof xml !== 'string' || !xml.trim()) {
    res.status(400).json({ error: 'RSS or Atom XML payload is required' });
    return;
  }

  try {
    const parser = new XMLParser({
      ignoreAttributes: false,
      trimValues: true,
    });
    const parsed = parser.parse(xml);

    const channel = parsed?.rss?.channel || parsed?.feed;
    if (!channel) {
      res.status(400).json({ error: 'Unrecognized RSS/Atom XML structure' });
      return;
    }

    const channelTitle =
      (typeof channel.title === 'string' ? channel.title : channel.title?.['#text']) ||
      sourceOverride ||
      'RSS Feed';

    const rawItems = channel.item || channel.entry || [];
    const itemsArray = Array.isArray(rawItems) ? rawItems : [rawItems];

    const dispatches: RawDispatchInput[] = itemsArray
      .slice(0, 25)
      .map((item: Record<string, unknown>) => {
        const title =
          typeof item.title === 'string'
            ? item.title
            : (item.title as Record<string, string>)?.['#text'] || '';
        const description =
          typeof item.description === 'string'
            ? item.description.replace(/<[^>]+>/g, ' ')
            : typeof item.summary === 'string'
            ? item.summary.replace(/<[^>]+>/g, ' ')
            : '';
        const link =
          typeof item.link === 'string'
            ? item.link
            : (item.link as Record<string, string>)?.['@_href'] || '#';
        const itemSource =
          typeof item.source === 'string'
            ? item.source
            : (item.source as Record<string, string>)?.['#text'] ||
              sourceOverride ||
              link ||
              channelTitle;

        return {
          sourceHint: String(itemSource),
          headline: String(title),
          excerpt: String(description).slice(0, 320),
          url: String(link),
          publishedAt:
            typeof item.pubDate === 'string'
              ? new Date(item.pubDate).toISOString()
              : new Date().toISOString(),
        };
      })
      .filter((d) => d.headline.trim().length > 0);

    if (dispatches.length === 0) {
      res.status(400).json({ error: 'No valid <item> or <entry> headlines found in XML' });
      return;
    }

    const clusters = clusterRawDispatches(dispatches);
    if (publishToWire) {
      storyStore = [...clusters, ...storyStore];
    }

    res.json({
      parsedItemsCount: dispatches.length,
      clusters,
      totalWireStories: storyStore.length,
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

const PORT = Number(process.env.PORT || 3001);
const HOST = process.env.NODE_ENV === 'production' ? '0.0.0.0' : '127.0.0.1';

if (process.env.VITEST !== 'true') {
  app.listen(PORT, HOST, () => {
    console.log(`Parallax Wire API listening on http://${HOST}:${PORT}`);
  });
}

export { app };
