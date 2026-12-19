import { config } from "../config.ts";
import { fetchText } from "../utils/fetch.ts";
import { parseFeed } from "../utils/feed.ts";

export type Tide = { time: string; type: "High" | "Low"; height: string };

/**
 * Today's high and low tides, in time order. The feed's one item lists them as lines like
 * "08:13 - High Tide (5.96m)".
 */
export async function fetchTides(): Promise<Tide[]> {
  const [today] = await parseFeed(await fetchText(config.tides.feed));
  const tides = [...(today?.contentSnippet ?? "").matchAll(/(\d{2}:\d{2}) - (High|Low) Tide \((\d+(?:\.\d+)?m)\)/g)].map(
    ([, time, type, height]) => ({ time, type: type as Tide["type"], height }),
  );
  if (tides.length === 0) throw new Error("no tide times in the feed");
  return tides.sort((a, b) => a.time.localeCompare(b.time));
}
