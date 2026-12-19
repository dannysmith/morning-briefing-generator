import { config, type Podcast } from "../config.ts";
import { cleanText, unlessInjection } from "../utils/clean.ts";
import { fetchFeedHead } from "../utils/fetch.ts";
import { gather, parseFeed, publishedAt, type Gathered } from "../utils/feed.ts";
import { isWithinHours } from "../utils/time.ts";

/** An episode. There's no link: Danny listens in his podcast app, and it keeps third-party links out. */
export type Episode = { show: string; title: string; published: Date; duration: string; summary: string };

/** Enough of each feed's newest episodes to cover the podcast window for shows that post daily. */
const EPISODES_TO_READ = 4;

/** New episodes from every configured podcast, newest first. */
export async function fetchEpisodes(now: Date): Promise<Gathered<Episode>> {
  const gathered = await gather(config.podcasts, async (podcast) =>
    parseEpisodes(await fetchFeedHead(podcast.feed, EPISODES_TO_READ), podcast, now),
  );
  gathered.items.sort((a, b) => b.published.getTime() - a.published.getTime());
  return gathered;
}

async function parseEpisodes(xml: string, podcast: Podcast, now: Date): Promise<Episode[]> {
  const episodes: Episode[] = [];
  for (const item of await parseFeed(xml)) {
    const published = publishedAt(item);
    if (!published || !isWithinHours(published, config.windowHours.podcasts, now)) continue;
    episodes.push({
      show: podcast.name,
      title: cleanText(item.title, 150),
      published,
      duration: formatDuration(item.itunes?.duration),
      summary: unlessInjection(cleanText(item.itunes?.summary ?? item.contentSnippet, 280), podcast.name),
    });
  }
  return episodes;
}

/** An iTunes duration ("3578", "34:21" or "02:25:34") as "1 h 0 min" or "34 min", or "" if missing. */
export function formatDuration(duration: string | undefined): string {
  if (!duration || !/^\d+(:\d+){0,2}$/.test(duration.trim())) return "";
  const seconds = duration
    .trim()
    .split(":")
    .reduce((total, part) => total * 60 + Number(part), 0);
  const minutes = Math.round(seconds / 60);
  return minutes < 60 ? `${minutes} min` : `${Math.floor(minutes / 60)} h ${minutes % 60} min`;
}
