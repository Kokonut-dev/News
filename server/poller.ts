import { XMLParser } from 'fast-xml-parser';
import { ParallaxDatabase } from './db.js';
import { clusterRawDispatches, RawDispatchInput } from '../shared/analyzer.js';
import { RssFeedSubscription, StoryCategory, StoryCluster } from '../shared/types.js';

export function parseRssOrAtomXml(
  xml: string,
  fallbackSourceHint: string,
  fallbackCategory: StoryCategory = 'World'
): RawDispatchInput[] {
  const parser = new XMLParser({
    ignoreAttributes: false,
    trimValues: true,
  });
  const parsed = parser.parse(xml);

  const channel = parsed?.rss?.channel || parsed?.feed || parsed?.['rdf:RDF'];
  if (!channel) {
    throw new Error('Unrecognized RSS 2.0 / Atom XML structure');
  }

  const channelTitle =
    (typeof channel.title === 'string' ? channel.title : channel.title?.['#text']) ||
    fallbackSourceHint ||
    'RSS Feed';

  const rawItems = channel.item || channel.entry || [];
  const itemsArray = Array.isArray(rawItems) ? rawItems : [rawItems];

  return itemsArray
    .slice(0, 25)
    .map((item: Record<string, unknown>) => {
      const title =
        typeof item.title === 'string'
          ? item.title
          : (item.title as Record<string, string>)?.['#text'] || '';

      const rawDesc =
        typeof item.description === 'string'
          ? item.description
          : typeof item.summary === 'string'
          ? item.summary
          : (item.summary as Record<string, string>)?.['#text'] ||
            (item['content:encoded'] as string) ||
            '';

      const cleanDesc = String(rawDesc)
        .replace(/<[^>]+>/g, ' ')
        .replace(/&nbsp;/gi, ' ')
        .replace(/&amp;/gi, '&')
        .replace(/&quot;/gi, '"')
        .replace(/&#39;/gi, "'")
        .replace(/\s+/g, ' ')
        .trim();

      let link = '#';
      if (typeof item.link === 'string') {
        link = item.link;
      } else if (Array.isArray(item.link)) {
        const firstHref = item.link.find((l) => l?.['@_href']);
        link = firstHref?.['@_href'] || '#';
      } else if (item.link && typeof item.link === 'object') {
        link = (item.link as Record<string, string>)['@_href'] || '#';
      }

      const itemSource =
        typeof item.source === 'string'
          ? item.source
          : (item.source as Record<string, string>)?.['#text'] ||
            fallbackSourceHint ||
            link ||
            channelTitle;

      const rawDate =
        (item.pubDate as string) ||
        (item.published as string) ||
        (item.updated as string) ||
        (item['dc:date'] as string);

      let isoDate = new Date().toISOString();
      if (rawDate) {
        const d = new Date(rawDate);
        if (!Number.isNaN(d.getTime())) isoDate = d.toISOString();
      }

      return {
        sourceHint: String(itemSource),
        headline: String(title).trim(),
        excerpt: cleanDesc.slice(0, 360),
        url: String(link),
        category: fallbackCategory,
        publishedAt: isoDate,
      };
    })
    .filter((d) => d.headline.length > 3);
}

export interface PollCycleReport {
  feedsAttempted: number;
  feedsSucceeded: number;
  feedsRestrictedOrFailed: number;
  newDispatchesStored: number;
  rebuiltLiveClusters: number;
}

export async function fetchSingleFeedUrl(
  feed: RssFeedSubscription,
  timeoutMs = 7000
): Promise<{
  status: RssFeedSubscription['lastStatus'];
  dispatches: RawDispatchInput[];
  error: string | null;
}> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const response = await fetch(feed.feedUrl, {
      signal: controller.signal,
      headers: {
        'User-Agent': 'ParallaxWireAggregator/2.0 (+https://github.com/Kokonut-dev/News)',
        Accept: 'application/rss+xml, application/atom+xml, application/xml, text/xml, */*',
      },
    });

    if (!response.ok) {
      return {
        status: response.status === 403 || response.status === 451 ? 'network-restricted' : 'error',
        dispatches: [],
        error: `HTTP ${response.status} ${response.statusText}`,
      };
    }

    const xml = await response.text();
    const sourceHint = feed.name.toLowerCase().includes('opinion')
      ? `${feed.sourceId} opinion`
      : feed.sourceId;
    const dispatches = parseRssOrAtomXml(xml, sourceHint, feed.category);

    return {
      status: 'ok',
      dispatches,
      error: null,
    };
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    const isNetworkBlock =
      /ECONNREFUSED|ENOTFOUND|EAI_AGAIN|fetch failed|aborted|network|forbidden|tunnel/i.test(msg);
    return {
      status: isNetworkBlock ? 'network-restricted' : 'error',
      dispatches: [],
      error: isNetworkBlock
        ? 'Outbound host blocked by environment firewall (works automatically on open-internet host)'
        : msg,
    };
  } finally {
    clearTimeout(timer);
  }
}

export async function runLivePollCycle(
  db: ParallaxDatabase,
  specificFeedId?: string
): Promise<PollCycleReport> {
  const allFeeds = db.getFeeds();
  const targetFeeds = specificFeedId
    ? allFeeds.filter((f) => f.id === specificFeedId)
    : allFeeds.filter((f) => f.enabled);

  let feedsSucceeded = 0;
  let feedsRestrictedOrFailed = 0;
  let newDispatchesStored = 0;

  // Poll in controlled concurrency batches of 6
  const batchSize = 6;
  for (let i = 0; i < targetFeeds.length; i += batchSize) {
    const batch = targetFeeds.slice(i, i + batchSize);
    const results = await Promise.all(batch.map((f) => fetchSingleFeedUrl(f)));

    for (let j = 0; j < batch.length; j++) {
      const feed = batch[j];
      const res = results[j];
      if (res.status === 'ok') {
        feedsSucceeded++;
        const inserted = db.insertRawDispatches(
          res.dispatches.map((d) => ({ ...d, feedId: feed.id }))
        );
        newDispatchesStored += inserted;
        db.updateFeedStatus(feed.id, 'ok', null, inserted);
      } else {
        feedsRestrictedOrFailed++;
        db.updateFeedStatus(feed.id, res.status, res.error, 0);
      }
    }
  }

  // Re-cluster stored raw dispatches into unified multi-outlet clusters if we have dispatches in DB
  const recentRaw = db.getRecentRawDispatches(240);
  let rebuiltLiveClusters = 0;

  if (recentRaw.length > 0) {
    const clustered: StoryCluster[] = clusterRawDispatches(recentRaw).map((c, idx) => ({
      ...c,
      id: `livepoll-cluster-${idx}-${c.neutralHeadline
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .slice(0, 36)}`,
      wireCode: `WIR-LIV-${String(idx + 1).padStart(3, '0')}`,
    }));
    // Promote multi-source clusters (2+ outlets) or up to top 15 live clusters
    const prioritized = clustered
      .sort((a, b) => b.articles.length - a.articles.length)
      .slice(0, 18);
    db.replaceLiveIngestedClusters(prioritized);
    rebuiltLiveClusters = prioritized.length;
  }

  return {
    feedsAttempted: targetFeeds.length,
    feedsSucceeded,
    feedsRestrictedOrFailed,
    newDispatchesStored,
    rebuiltLiveClusters,
  };
}
