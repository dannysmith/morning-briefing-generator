import { config, type Podcast } from "../config.ts";
import { cleanText, unlessInjection } from "../utils/clean.ts";
import { fetchJson } from "../utils/fetch.ts";
import { gather, type Gathered } from "../utils/feed.ts";
import { isWithinHours } from "../utils/time.ts";

/** An episode. There's no link: Danny listens in his podcast app, and it keeps third-party links out. */
export type Episode = { show: string; title: string; published: Date; duration: string; summary: string };

/** One result from Apple's lookup. The first is the show itself; the rest are its latest episodes. */
type AppleResult = {
  kind?: string;
  trackName?: string;
  releaseDate?: string;
  trackTimeMillis?: number;
  description?: string;
};

/** Enough of each show's latest episodes to cover the podcast window for shows that post daily. */
const EPISODES_TO_READ = 4;

/** New episodes from every configured podcast, newest first. */
export async function fetchEpisodes(now: Date): Promise<Gathered<Episode>> {
  const gathered = await gather(config.podcasts, async (podcast) => {
    const params = new URLSearchParams({
      id: String(podcast.appleId),
      entity: "podcastEpisode",
      sort: "recent",
      limit: String(EPISODES_TO_READ),
    });
    const { results } = await fetchJson<{ results: AppleResult[] }>(`https://itunes.apple.com/lookup?${params}`);
    return parseEpisodes(results, podcast, now);
  });
  gathered.items.sort((a, b) => b.published.getTime() - a.published.getTime());
  return gathered;
}

export function parseEpisodes(results: AppleResult[], podcast: Podcast, now: Date): Episode[] {
  return results.flatMap((result) => {
    const published = new Date(result.releaseDate ?? "");
    if (result.kind !== "podcast-episode" || !isWithinHours(published, config.windowHours.podcasts, now)) return [];
    return [
      {
        show: podcast.name,
        title: cleanText(result.trackName, 150),
        published,
        duration: formatLength(result.trackTimeMillis),
        summary: unlessInjection(cleanText(result.description, 280), podcast.name),
      },
    ];
  });
}

/** An episode's length as "34 min" or "2 h 26 min", or "" if Apple doesn't give one. */
export function formatLength(milliseconds: number | undefined): string {
  if (!milliseconds) return "";
  const minutes = Math.round(milliseconds / 60_000);
  return minutes < 60 ? `${minutes} min` : `${Math.floor(minutes / 60)} h ${minutes % 60} min`;
}
