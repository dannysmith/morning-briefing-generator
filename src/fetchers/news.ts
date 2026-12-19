import { config } from "../config.ts";
import { cleanText, linkOn, unlessInjection } from "../utils/clean.ts";
import { fetchText } from "../utils/fetch.ts";
import { gather, parseFeed, publishedAt, type FeedItem, type Gathered } from "../utils/feed.ts";
import { isWithinHours } from "../utils/time.ts";

/** A headline. `source` is the BBC section, and empty for Techmeme. */
export type Headline = { source: string; title: string; published: Date; link: string; summary: string };

/**
 * Recent BBC headlines from the UK, World and Technology feeds, newest first. A story in more
 * than one feed is listed once. The skill picks which matter.
 */
export async function fetchBbc(now: Date): Promise<Gathered<Headline>> {
  const sections = Object.entries(config.bbcFeeds).map(([name, feed]) => ({ name, feed }));
  const gathered = await gather(sections, async ({ name, feed }) =>
    (await recentItems(await fetchText(feed), config.windowHours.news, now)).flatMap(([item, published]) => {
      const link = linkOn(item.link, "bbc.co.uk") ?? linkOn(item.link, "bbc.com");
      if (!link) return [];
      const summary = unlessInjection(cleanText(item.contentSnippet, 280), `BBC ${name}`);
      return [{ source: name, title: cleanText(item.title, 150), published, link, summary }];
    }),
  );
  gathered.items.sort((a, b) => b.published.getTime() - a.published.getTime());
  const seen = new Set<string>();
  gathered.items = gathered.items.filter(({ link, title }) => {
    const repeat = seen.has(link) || seen.has(title);
    seen.add(link).add(title);
    return !repeat;
  });
  return gathered;
}

/**
 * Recent Techmeme headlines, newest first: a quick read on what's big in tech. Each title
 * already ends with its source, like "(Ina Fried/Axios)".
 */
export async function fetchTechmeme(now: Date): Promise<Headline[]> {
  const items = await recentItems(await fetchText(config.techmemeFeed), config.windowHours.tech, now);
  return items.flatMap(([item, published]) => {
    const link = linkOn(item.link, "techmeme.com");
    return link ? [{ source: "", title: cleanText(item.title, 300), published, link, summary: "" }] : [];
  });
}

/** The feed's items from within the last `hours`, with their publication times. */
async function recentItems(xml: string, hours: number, now: Date): Promise<[FeedItem, Date][]> {
  return (await parseFeed(xml)).flatMap((item) => {
    const published = publishedAt(item);
    return published && isWithinHours(published, hours, now) ? [[item, published] as [FeedItem, Date]] : [];
  });
}
