import { DatabaseSync } from 'node:sqlite';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  PollerStatusSummary,
  RssFeedSubscription,
  StoryCategory,
  StoryCluster,
} from '../shared/types.js';
import { INITIAL_STORY_CLUSTERS } from '../shared/stories.js';
import { DEFAULT_RSS_FEEDS } from '../shared/defaultFeeds.js';
import { RawDispatchInput } from '../shared/analyzer.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DATA_DIR = path.resolve(__dirname, '../data');

export function resolveDbPath(): string {
  if (process.env.PARALLAX_DB_PATH) {
    return process.env.PARALLAX_DB_PATH;
  }
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  return path.join(DATA_DIR, 'parallax.sqlite');
}

export class ParallaxDatabase {
  private db: DatabaseSync;
  public readonly dbPath: string;
  private lastCycleAt: string | null = null;

  constructor(customPath?: string) {
    this.dbPath = customPath || resolveDbPath();
    this.db = new DatabaseSync(this.dbPath);
    this.initSchema();
    this.seedDefaultsIfNeeded();
  }

  private initSchema(): void {
    this.db.exec(`
      PRAGMA journal_mode = WAL;

      CREATE TABLE IF NOT EXISTS story_clusters (
        id TEXT PRIMARY KEY,
        updated_at TEXT NOT NULL,
        is_custom INTEGER NOT NULL DEFAULT 0,
        payload_json TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS rss_subscriptions (
        id TEXT PRIMARY KEY,
        source_id TEXT NOT NULL,
        name TEXT NOT NULL,
        feed_url TEXT NOT NULL UNIQUE,
        category TEXT NOT NULL,
        enabled INTEGER NOT NULL DEFAULT 1,
        last_polled_at TEXT,
        last_status TEXT NOT NULL DEFAULT 'never',
        last_error TEXT,
        items_ingested INTEGER NOT NULL DEFAULT 0
      );

      CREATE TABLE IF NOT EXISTS raw_dispatches (
        dedup_hash TEXT PRIMARY KEY,
        feed_id TEXT,
        source_hint TEXT NOT NULL,
        headline TEXT NOT NULL,
        excerpt TEXT NOT NULL,
        url TEXT NOT NULL,
        category TEXT NOT NULL,
        published_at TEXT NOT NULL,
        ingested_at TEXT NOT NULL
      );
    `);
  }

  private seedDefaultsIfNeeded(): void {
    const clusterCountRow = this.db
      .prepare('SELECT COUNT(*) as cnt FROM story_clusters')
      .get() as { cnt: number };

    if (clusterCountRow.cnt === 0) {
      const insertCluster = this.db.prepare(
        'INSERT INTO story_clusters (id, updated_at, is_custom, payload_json) VALUES (?, ?, ?, ?)'
      );
      for (const cluster of INITIAL_STORY_CLUSTERS) {
        insertCluster.run(
          cluster.id,
          cluster.updatedAt,
          cluster.isCustomIngested ? 1 : 0,
          JSON.stringify(cluster)
        );
      }
    }

    const feedCountRow = this.db
      .prepare('SELECT COUNT(*) as cnt FROM rss_subscriptions')
      .get() as { cnt: number };

    if (feedCountRow.cnt === 0) {
      const insertFeed = this.db.prepare(`
        INSERT INTO rss_subscriptions (
          id, source_id, name, feed_url, category, enabled, last_polled_at, last_status, last_error, items_ingested
        ) VALUES (?, ?, ?, ?, ?, ?, NULL, 'never', NULL, 0)
      `);
      for (const feed of DEFAULT_RSS_FEEDS) {
        insertFeed.run(
          feed.id,
          feed.sourceId,
          feed.name,
          feed.feedUrl,
          feed.category,
          feed.enabled ? 1 : 0
        );
      }
    }
  }

  public getAllStories(): StoryCluster[] {
    const rows = this.db
      .prepare('SELECT payload_json FROM story_clusters ORDER BY updated_at DESC')
      .all() as Array<{ payload_json: string }>;
    return rows.map((r) => JSON.parse(r.payload_json) as StoryCluster);
  }

  public upsertStoryClusters(clusters: StoryCluster[]): void {
    const stmt = this.db.prepare(`
      INSERT INTO story_clusters (id, updated_at, is_custom, payload_json)
      VALUES (?, ?, ?, ?)
      ON CONFLICT(id) DO UPDATE SET
        updated_at = excluded.updated_at,
        payload_json = excluded.payload_json
    `);

    for (const c of clusters) {
      stmt.run(
        c.id,
        c.updatedAt,
        c.isCustomIngested ? 1 : 0,
        JSON.stringify(c)
      );
    }
  }

  public replaceLiveIngestedClusters(liveClusters: StoryCluster[]): void {
    // Remove older auto-polled clusters (prefixed 'livepoll-') while keeping editorial baseline + manual clusters
    this.db.prepare("DELETE FROM story_clusters WHERE id LIKE 'livepoll-%'").run();
    this.upsertStoryClusters(liveClusters);
  }

  public deleteCluster(id: string): boolean {
    const res = this.db.prepare('DELETE FROM story_clusters WHERE id = ?').run(id);
    return Number(res.changes) > 0;
  }

  public getFeeds(): RssFeedSubscription[] {
    const rows = this.db
      .prepare('SELECT * FROM rss_subscriptions ORDER BY name ASC')
      .all() as Array<Record<string, unknown>>;

    return rows.map((r) => ({
      id: String(r.id),
      sourceId: String(r.source_id),
      name: String(r.name),
      feedUrl: String(r.feed_url),
      category: String(r.category) as StoryCategory,
      enabled: Boolean(r.enabled),
      lastPolledAt: r.last_polled_at ? String(r.last_polled_at) : null,
      lastStatus: String(r.last_status) as RssFeedSubscription['lastStatus'],
      lastError: r.last_error ? String(r.last_error) : null,
      itemsIngested: Number(r.items_ingested || 0),
    }));
  }

  public addFeed(input: {
    sourceId: string;
    name: string;
    feedUrl: string;
    category: StoryCategory;
  }): RssFeedSubscription {
    const id = `feed-custom-${Date.now()}`;
    this.db
      .prepare(
        `INSERT INTO rss_subscriptions (
          id, source_id, name, feed_url, category, enabled, last_polled_at, last_status, last_error, items_ingested
        ) VALUES (?, ?, ?, ?, ?, 1, NULL, 'never', NULL, 0)`
      )
      .run(id, input.sourceId, input.name, input.feedUrl, input.category);

    return {
      id,
      sourceId: input.sourceId,
      name: input.name,
      feedUrl: input.feedUrl,
      category: input.category,
      enabled: true,
      lastPolledAt: null,
      lastStatus: 'never',
      lastError: null,
      itemsIngested: 0,
    };
  }

  public toggleFeed(id: string, enabled: boolean): void {
    this.db
      .prepare('UPDATE rss_subscriptions SET enabled = ? WHERE id = ?')
      .run(enabled ? 1 : 0, id);
  }

  public deleteFeed(id: string): void {
    this.db.prepare('DELETE FROM rss_subscriptions WHERE id = ?').run(id);
  }

  public updateFeedStatus(
    id: string,
    status: RssFeedSubscription['lastStatus'],
    errorMsg: string | null,
    addedItems: number
  ): void {
    const now = new Date().toISOString();
    this.lastCycleAt = now;
    this.db
      .prepare(
        `UPDATE rss_subscriptions
         SET last_polled_at = ?,
             last_status = ?,
             last_error = ?,
             items_ingested = items_ingested + ?
         WHERE id = ?`
      )
      .run(now, status, errorMsg, addedItems, id);
  }

  public insertRawDispatches(
    dispatches: Array<RawDispatchInput & { feedId?: string }>
  ): number {
    const stmt = this.db.prepare(`
      INSERT OR IGNORE INTO raw_dispatches (
        dedup_hash, feed_id, source_hint, headline, excerpt, url, category, published_at, ingested_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    let inserted = 0;
    const now = new Date().toISOString();
    for (const d of dispatches) {
      const key = `${(d.sourceHint || '').toLowerCase()}::${d.headline
        .trim()
        .toLowerCase()
        .slice(0, 140)}`;
      const res = stmt.run(
        key,
        d.feedId || null,
        d.sourceHint,
        d.headline.trim(),
        (d.excerpt || '').trim(),
        d.url || '#',
        d.category || 'World',
        d.publishedAt || now,
        now
      );
      if (Number(res.changes) > 0) inserted++;
    }
    return inserted;
  }

  public getRecentRawDispatches(limit = 200): RawDispatchInput[] {
    const rows = this.db
      .prepare(
        'SELECT source_hint, headline, excerpt, url, category, published_at FROM raw_dispatches ORDER BY published_at DESC LIMIT ?'
      )
      .all(limit) as Array<Record<string, unknown>>;

    return rows.map((r) => ({
      sourceHint: String(r.source_hint),
      headline: String(r.headline),
      excerpt: String(r.excerpt),
      url: String(r.url),
      category: String(r.category) as StoryCategory,
      publishedAt: String(r.published_at),
    }));
  }

  public getStatusSummary(autoPollMinutes: number): PollerStatusSummary {
    const totalFeeds = (
      this.db.prepare('SELECT COUNT(*) as c FROM rss_subscriptions').get() as { c: number }
    ).c;
    const enabledFeeds = (
      this.db
        .prepare('SELECT COUNT(*) as c FROM rss_subscriptions WHERE enabled = 1')
        .get() as { c: number }
    ).c;
    const persistedClustersCount = (
      this.db.prepare('SELECT COUNT(*) as c FROM story_clusters').get() as { c: number }
    ).c;
    const persistedDispatchesCount = (
      this.db.prepare('SELECT COUNT(*) as c FROM raw_dispatches').get() as { c: number }
    ).c;

    return {
      totalFeeds,
      enabledFeeds,
      lastCycleAt: this.lastCycleAt,
      autoPollMinutes,
      persistedClustersCount,
      persistedDispatchesCount,
      databasePath: path.basename(this.dbPath),
    };
  }
}
