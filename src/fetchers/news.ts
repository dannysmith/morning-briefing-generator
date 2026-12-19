import { config } from "../config.ts";
import { cleanText, linkOn, unlessInjection } from "../utils/clean.ts";
import { fetchText } from "../utils/fetch.ts";
import { gather, parseFeed, publishedAt, type FeedItem } from "../utils/feed.ts";
import { isWithinHours } from "../utils/time.ts";

/** A BBC headline. `section` is the feed it came from: "Front page", "UK", "World" or "Technology". */
export type Headline = { section: string; title: string; published: Date; link: string; summary: string };

/** BBC news: the front page in its own order, then other recent headlines, newest first. */
export type BbcNews = { frontPage: Headline[]; others: Headline[]; failed: string[] };

/** The BBC's review of the day's newspaper front pages. */
export type Papers = { title: string; published: Date; link: string; paragraphs: string[] };

/** A story from Techmeme's Top News, in Techmeme's order. `coverage` counts the other outlets it lists. */
export type TechStory = { title: string; credit: string; link: string; coverage: number };

/**
 * Recent BBC headlines. The front page keeps the BBC's own order, the nearest thing to a
 * ranking. Headlines from the UK, World and Technology feeds that aren't on the front page come
 * after it, without descriptions, so the section stays a manageable size.
 */
export async function fetchBbc(now: Date): Promise<BbcNews> {
  const sources = [
    { name: "Front page", feed: config.bbc.frontPage },
    ...Object.entries(config.bbc.sections).map(([name, feed]) => ({ name, feed })),
  ];
  const { items, failed } = await gather(sources, async ({ name, feed }) =>
    (await recentItems(await fetchText(feed), config.windowHours.news, now)).flatMap(([item, published]) => {
      const link = linkOn(item.link, "bbc.co.uk") ?? linkOn(item.link, "bbc.com");
      // The front-page feed includes sport, iPlayer and the like; keep news only.
      if (!link || !new URL(link).pathname.startsWith("/news/")) return [];
      const summary = unlessInjection(cleanText(item.contentSnippet, 280), `BBC ${name}`);
      return [{ section: name, title: cleanText(item.title, 150), published, link, summary }];
    }),
  );

  const frontPage = items.filter((headline) => headline.section === "Front page");
  const seen = new Set(frontPage.flatMap(({ link, title }) => [link, title]));
  const others = items
    .filter((headline) => headline.section !== "Front page")
    .sort((a, b) => b.published.getTime() - a.published.getTime())
    .filter(({ link, title }) => {
      const repeat = seen.has(link) || seen.has(title);
      seen.add(link).add(title);
      return !repeat;
    });
  return { frontPage, others, failed };
}

/** Today's newspaper review from the BBC, or undefined if there isn't one in the window yet. */
export async function fetchPapers(now: Date): Promise<Papers | undefined> {
  const [latest] = await recentItems(await fetchText(config.bbc.papers), config.windowHours.papers, now);
  const link = latest && linkOn(latest[0].link, "bbc.co.uk");
  if (!link) return undefined;
  return {
    title: cleanText(latest[0].title, 150),
    published: latest[1],
    link,
    paragraphs: articleParagraphs(await fetchText(link)).map((paragraph) => unlessInjection(paragraph, "BBC papers")),
  };
}

/**
 * The paragraphs of a BBC article page, cleaned, up to `maxLength` characters in all. Skips the
 * visually hidden text the BBC adds for screen readers (", external" after each link), short
 * lines like image captions, and the newsletter plug at the end.
 */
export function articleParagraphs(html: string, maxLength = 3000): string[] {
  const start = html.indexOf("<article");
  const body = start === -1 ? "" : html.slice(start, html.indexOf("</article>", start));
  const paragraphs: string[] = [];
  let length = 0;
  for (const [, inner] of body.matchAll(/<p(?:\s[^>]*)?>([\s\S]*?)<\/p>/g)) {
    const text = cleanText(inner.replace(/<span[^>]*visually-hidden[^>]*>[\s\S]*?<\/span>/g, ""), 600);
    if (text.length < 40 || text.startsWith("Sign up for our")) continue;
    if (length + text.length > maxLength) break;
    paragraphs.push(text);
    length += text.length;
  }
  return paragraphs;
}

/** The top stories from Techmeme's homepage, in Techmeme's order. */
export async function fetchTechmeme(): Promise<TechStory[]> {
  return parseTechmeme(await fetchText(config.techmeme.homepage)).slice(0, config.techmeme.stories);
}

/**
 * Stories from the homepage's Top News section. Each cluster starts with an anchor naming its
 * permalink (`a261218p18` is techmeme.com/261218/p18), then the credit, the headline, and a
 * "More:" list of other outlets covering it.
 */
export function parseTechmeme(html: string): TechStory[] {
  const start = html.indexOf("Top News</H2>");
  if (start === -1) throw new Error("no Top News section on Techmeme's homepage");
  const end = html.indexOf("<H2", start);
  const section = html.slice(start, end === -1 ? undefined : end);
  return section
    .split('<DIV CLASS="clus">')
    .slice(1)
    .flatMap((cluster) => {
      const anchor = cluster.match(/<A NAME="a(\d{6})(p\d+)">/);
      const title = cluster.match(/CLASS="ourh" HREF="[^"]*">([\s\S]*?)<\/A>/);
      if (!anchor || !title) return [];
      const more = cluster.match(/More:<\/SPAN>[\s\S]*?<span class="bls">([\s\S]*?)<\/span>/);
      return [
        {
          title: cleanText(title[1], 300),
          credit: cleanText(cluster.match(/<CITE>([\s\S]*?)<\/CITE>/)?.[1], 80).replace(/\s*:$/, ""),
          link: `https://www.techmeme.com/${anchor[1]}/${anchor[2]}#a${anchor[1]}${anchor[2]}`,
          coverage: more ? (more[1].match(/<A /g)?.length ?? 0) : 0,
        },
      ];
    });
}

/** The feed's items from within the last `hours`, in feed order, with their publication times. */
async function recentItems(xml: string, hours: number, now: Date): Promise<[FeedItem, Date][]> {
  return (await parseFeed(xml)).flatMap((item) => {
    const published = publishedAt(item);
    return published && isWithinHours(published, hours, now) ? [[item, published] as [FeedItem, Date]] : [];
  });
}
