import {
  clusterRawDispatches,
  RawDispatchInput,
} from '../../shared/analyzer';
import { StoryCategory, StoryCluster } from '../../shared/types';

export function parseRssXmlInBrowser(
  xml: string,
  fallbackSourceHint = '',
  fallbackCategory: StoryCategory = 'World'
): { parsedItemsCount: number; clusters: StoryCluster[] } {
  const domParser = new DOMParser();
  const doc = domParser.parseFromString(xml, 'text/xml');
  const parseError = doc.querySelector('parsererror');
  if (parseError) {
    throw new Error('Invalid RSS/Atom XML syntax');
  }

  const channelTitle =
    doc.querySelector('channel > title')?.textContent?.trim() ||
    doc.querySelector('feed > title')?.textContent?.trim() ||
    fallbackSourceHint ||
    'RSS Feed';

  const items = Array.from(doc.querySelectorAll('item, entry')).slice(0, 25);
  const dispatches: RawDispatchInput[] = items
    .map((el) => {
      const headline = el.querySelector('title')?.textContent?.trim() || '';
      const rawDesc =
        el.querySelector('description')?.textContent ||
        el.querySelector('summary')?.textContent ||
        el.querySelector('content')?.textContent ||
        '';
      const cleanDesc = rawDesc.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
      const linkEl = el.querySelector('link');
      const url =
        linkEl?.getAttribute('href') || linkEl?.textContent?.trim() || '#';
      const sourceEl = el.querySelector('source')?.textContent?.trim();
      const pubDate =
        el.querySelector('pubDate')?.textContent ||
        el.querySelector('published')?.textContent ||
        el.querySelector('updated')?.textContent;

      let isoDate = new Date().toISOString();
      if (pubDate) {
        const d = new Date(pubDate);
        if (!Number.isNaN(d.getTime())) isoDate = d.toISOString();
      }

      return {
        sourceHint: sourceEl || fallbackSourceHint || url || channelTitle,
        headline,
        excerpt: cleanDesc.slice(0, 360),
        url,
        category: fallbackCategory,
        publishedAt: isoDate,
      };
    })
    .filter((d) => d.headline.length > 3);

  if (dispatches.length === 0) {
    throw new Error('No <item> or <entry> headlines found in XML');
  }

  return {
    parsedItemsCount: dispatches.length,
    clusters: clusterRawDispatches(dispatches),
  };
}
