import Parser from "rss-parser";

/** Item fields rss-parser doesn't read by default: YouTube's video ID and media group, and Atom categories. */
type ExtraFields = {
  videoId?: string;
  mediaGroup?: { "media:description"?: string[] };
  /** Raw `<category>` elements: text in RSS, a `term` attribute in Atom. */
  categoryElements?: ({ _?: string; $?: { term?: string } } | string)[];
  itunes?: { duration?: string; summary?: string };
};

export type FeedItem = Parser.Item & ExtraFields;

const parser = new Parser<object, ExtraFields>({
  customFields: {
    item: [
      ["yt:videoId", "videoId"],
      ["media:group", "mediaGroup"],
      ["category", "categoryElements", { keepArray: true }],
    ],
  },
});

export async function parseFeed(xml: string): Promise<FeedItem[]> {
  return (await parser.parseString(xml)).items;
}

/** The item's publication time, or undefined if the feed gave none it could parse. */
export function publishedAt(item: FeedItem): Date | undefined {
  const date = new Date(item.isoDate ?? item.pubDate ?? "");
  return Number.isNaN(date.getTime()) ? undefined : date;
}

/** Category names, from RSS `<category>` text or Atom `term` attributes. */
export function categoryNames(item: FeedItem): string[] {
  return (item.categoryElements ?? [])
    .map((category) => (typeof category === "string" ? category : (category.$?.term ?? category._)))
    .filter((name): name is string => Boolean(name));
}

/** Items gathered from several sources, plus the names of any that couldn't be fetched. */
export type Gathered<T> = { items: T[]; failed: string[] };

/** Fetches every source in parallel. A source that fails is named in `failed` rather than failing the lot. */
export async function gather<S extends { name: string }, T>(
  sources: S[],
  fetchItems: (source: S) => Promise<T[]>,
): Promise<Gathered<T>> {
  const results = await Promise.allSettled(sources.map(fetchItems));
  const gathered: Gathered<T> = { items: [], failed: [] };
  results.forEach((result, i) => {
    if (result.status === "fulfilled") {
      gathered.items.push(...result.value);
    } else {
      console.error(`${sources[i].name}: ${(result.reason as Error).message}`);
      gathered.failed.push(sources[i].name);
    }
  });
  return gathered;
}
