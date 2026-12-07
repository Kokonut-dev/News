import http from 'node:http';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { ParallaxDatabase } from '../server/db';
import { runLivePollCycle } from '../server/poller';

const tempFiles: string[] = [];

afterEach(() => {
  for (const f of tempFiles.splice(0)) {
    for (const suffix of ['', '-wal', '-shm']) {
      if (fs.existsSync(f + suffix)) {
        fs.unlinkSync(f + suffix);
      }
    }
  }
});

describe('SQLite Persistence & Live URL RSS Poller', () => {
  it('seeds initial clusters & 28 RSS subscriptions and persists custom clusters across restarts', () => {
    const tmpDb = path.join(os.tmpdir(), `parallax-test-${Date.now()}.sqlite`);
    tempFiles.push(tmpDb);

    const db1 = new ParallaxDatabase(tmpDb);
    expect(db1.getAllStories().length).toBeGreaterThanOrEqual(6);
    expect(db1.getFeeds().length).toBe(28);

    const added = db1.addFeed({
      sourceId: 'reuters',
      name: 'Test Wire RSS',
      feedUrl: 'http://127.0.0.1:59999/rss.xml',
      category: 'Economy & Trade',
    });
    expect(added.enabled).toBe(true);

    // Re-open same SQLite database file to verify disk persistence
    const db2 = new ParallaxDatabase(tmpDb);
    expect(db2.getFeeds().some((f) => f.feedUrl === 'http://127.0.0.1:59999/rss.xml')).toBe(true);
  });

  it('fetches live RSS XML over HTTP, deduplicates dispatches in SQLite, and builds cross-spectrum clusters', async () => {
    const tmpDb = path.join(os.tmpdir(), `parallax-poll-${Date.now()}.sqlite`);
    tempFiles.push(tmpDb);

    const sampleXml = `<?xml version="1.0" encoding="UTF-8"?>
      <rss version="2.0">
        <channel>
          <title>Local Wire Test</title>
          <item>
            <title>European Central Bank holds interest rates steady at Frankfurt meeting</title>
            <description>Reuters — Policymakers cite moderating Eurozone services inflation.</description>
            <source>reuters.com</source>
            <link>https://www.reuters.com/markets/ecb</link>
          </item>
          <item>
            <title>Frankfurt Central Bank Oligarchs Keep Rates High Amid Austerity Squeeze</title>
            <description>Opinion: Corporate super-profits rise while EuropeanCentralBank holds interest rates steady at Frankfurt meeting.</description>
            <source>jacobin.com</source>
            <link>https://jacobin.com/ecb</link>
          </item>
          <item>
            <title>Runaway Spending Forces European Central Bank to Hold Interest Rates Steady in Frankfurt</title>
            <description>Brussels bureaucrats leave Frankfurt monetary policymakers little room to cut.</description>
            <source>wsj.com</source>
            <link>https://www.wsj.com/ecb</link>
          </item>
        </channel>
      </rss>`;

    const server = http.createServer((_req, res) => {
      res.writeHead(200, { 'Content-Type': 'application/rss+xml' });
      res.end(sampleXml);
    });

    await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', () => resolve()));
    const addr = server.address();
    const port = typeof addr === 'object' && addr ? addr.port : 0;

    try {
      const db = new ParallaxDatabase(tmpDb);
      const localFeed = db.addFeed({
        sourceId: 'reuters',
        name: 'Local HTTP Mock RSS',
        feedUrl: `http://127.0.0.1:${port}/feed.xml`,
        category: 'Economy & Trade',
      });

      const report = await runLivePollCycle(db, localFeed.id);
      expect(report.feedsSucceeded).toBe(1);
      expect(report.newDispatchesStored).toBe(3);
      expect(report.rebuiltLiveClusters).toBeGreaterThanOrEqual(1);

      const allStories = db.getAllStories();
      const ecbCluster = allStories.find((s) => s.id.startsWith('livepoll-cluster-'));
      expect(ecbCluster).toBeDefined();
      expect(ecbCluster!.articles.length).toBe(3);

      // Re-polling identical XML should deduplicate (0 new dispatches inserted)
      const secondReport = await runLivePollCycle(db, localFeed.id);
      expect(secondReport.newDispatchesStored).toBe(0);
    } finally {
      server.close();
    }
  });
});
