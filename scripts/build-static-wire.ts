import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { DEFAULT_RSS_FEEDS } from '../shared/defaultFeeds.js';
import { INITIAL_STORY_CLUSTERS } from '../shared/stories.js';
import { NEWS_SOURCES } from '../shared/sources.js';
import { clusterRawDispatches, RawDispatchInput } from '../shared/analyzer.js';
import { fetchSingleFeedUrl } from '../server/poller.js';
import { RssFeedSubscription, StaticWireSnapshot, StoryCluster } from '../shared/types.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PUBLIC_DIR = path.resolve(__dirname, '../public');
const OUTPUT_FILE = path.join(PUBLIC_DIR, 'live-wire.json');

async function main() {
  if (!fs.existsSync(PUBLIC_DIR)) {
    fs.mkdirSync(PUBLIC_DIR, { recursive: true });
  }

  console.log(`[PARALLAX Static Wire] Polling ${DEFAULT_RSS_FEEDS.length} cross-spectrum RSS/Atom feeds...`);

  const feedResults: RssFeedSubscription[] = [];
  const allRawDispatches: RawDispatchInput[] = [];
  let feedsSucceeded = 0;

  const batchSize = 7;
  for (let i = 0; i < DEFAULT_RSS_FEEDS.length; i += batchSize) {
    const batch = DEFAULT_RSS_FEEDS.slice(i, i + batchSize);
    const settled = await Promise.all(
      batch.map(async (f) => {
        const sub: RssFeedSubscription = {
          ...f,
          lastPolledAt: null,
          lastStatus: 'never',
          lastError: null,
          itemsIngested: 0,
        };
        const res = await fetchSingleFeedUrl(sub, 9000);
        return { sub, res };
      })
    );

    for (const { sub, res } of settled) {
      const nowIso = new Date().toISOString();
      if (res.status === 'ok') {
        feedsSucceeded++;
        allRawDispatches.push(...res.dispatches);
        feedResults.push({
          ...sub,
          lastPolledAt: nowIso,
          lastStatus: 'ok',
          lastError: null,
          itemsIngested: res.dispatches.length,
        });
        console.log(`  ✓ ${sub.name}: ${res.dispatches.length} dispatches`);
      } else {
        feedResults.push({
          ...sub,
          lastPolledAt: nowIso,
          lastStatus: res.status,
          lastError: res.error,
          itemsIngested: 0,
        });
        console.log(`  - ${sub.name}: ${res.status} (${res.error})`);
      }
    }
  }

  // Deduplicate raw dispatches by source + normalized headline
  const seen = new Set<string>();
  const uniqueDispatches: RawDispatchInput[] = [];
  for (const d of allRawDispatches) {
    const key = `${d.sourceHint.toLowerCase()}::${d.headline.trim().toLowerCase().slice(0, 120)}`;
    if (!seen.has(key)) {
      seen.add(key);
      uniqueDispatches.push(d);
    }
  }

  let liveClusters: StoryCluster[] = [];
  if (uniqueDispatches.length > 0) {
    const rawClusters = clusterRawDispatches(uniqueDispatches, 0.16);
    // Prioritize multi-outlet cross-spectrum clusters first, then highest-rigor recent dispatches
    liveClusters = rawClusters
      .sort((a, b) => {
        if (b.articles.length !== a.articles.length) {
          return b.articles.length - a.articles.length;
        }
        return new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime();
      })
      .slice(0, 28)
      .map((c, idx) => ({
        ...c,
        id: `gh-live-${idx + 1}-${c.neutralHeadline
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, '-')
          .slice(0, 32)}`,
        wireCode: `GHW-LIV-${String(idx + 1).padStart(3, '0')}`,
        dateline:
          c.articles.length >= 2
            ? `${c.articles.length}-OUTLET LIVE CLUSTER`
            : 'SINGLE-WIRE DISPATCH',
      }));
  }

  // Combine live multi-source RSS clusters at the top with deep editorial reference dossiers
  const mergedStories: StoryCluster[] =
    liveClusters.length > 0
      ? [...liveClusters, ...INITIAL_STORY_CLUSTERS]
      : [...INITIAL_STORY_CLUSTERS];

  const snapshot: StaticWireSnapshot = {
    generatedAt: new Date().toISOString(),
    mode: feedsSucceeded > 0 ? 'github-actions-live' : 'seeded-fallback',
    feedsAttempted: DEFAULT_RSS_FEEDS.length,
    feedsSucceeded,
    rawDispatchesFetched: uniqueDispatches.length,
    liveClusterCount: liveClusters.length,
    feeds: feedResults,
    stories: mergedStories,
  };

  fs.writeFileSync(OUTPUT_FILE, JSON.stringify(snapshot, null, 2), 'utf-8');
  // Also emit media_sources.json (Kagi Kite-style open transparency export)
  fs.writeFileSync(
    path.join(PUBLIC_DIR, 'media-sources.json'),
    JSON.stringify({ generatedAt: snapshot.generatedAt, sources: NEWS_SOURCES }, null, 2),
    'utf-8'
  );

  console.log(
    `[PARALLAX Static Wire] Wrote ${OUTPUT_FILE} (${feedsSucceeded}/${DEFAULT_RSS_FEEDS.length} feeds live, ${uniqueDispatches.length} dispatches -> ${liveClusters.length} live clusters + ${INITIAL_STORY_CLUSTERS.length} deep dossiers).`
  );
}

main().catch((err) => {
  console.error('[PARALLAX Static Wire] Fatal error:', err);
  process.exit(1);
});
