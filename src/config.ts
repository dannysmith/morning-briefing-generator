/**
 * What the briefing covers. The generator reads all of it. The skill build also reads the
 * sources' names and notes, so the morning planning skill knows each source and how to treat it.
 * To follow a new channel, podcast or blog, add one entry here.
 */

/** A source as the skill sees it: a name, and optionally how to treat its items. */
export type Source = { name: string; note?: string };
export type YouTubeChannel = Source & { channelId: string };
export type Podcast = Source & { feed: string };
/** `host` is the only host the blog's item links may point to. */
export type Blog = Source & { feed: string; host: string };

export const config = {
  location: { name: "London", latitude: 51.5072, longitude: -0.1276, timeZone: "Europe/London" },
  tides: { place: "London Bridge", feed: "https://www.tidetimes.org.uk/london-bridge-tower-pier-tide-times.rss" },

  /** How many hours back an item still counts as new, per section. */
  windowHours: { youtube: 48, podcasts: 72, blogs: 24, news: 24, tech: 24, bluesky: 24 },

  youtube: [
    {
      name: "Theo (t3.gg)",
      channelId: "UCbRP3c757lWg9M-U7TyEkXA",
      note: "Say what each video is about. Danny may not watch it.",
    },
    { name: "Alec Steele", channelId: "UCWizIdwZdmr43zfxlCktmNw", note: "Danny watches every one." },
    { name: "Colin Furze", channelId: "UCp68_FLety0O-n9QU6phsgw", note: "Posts rarely, so always mention a new one." },
    {
      name: "Pixlriffs",
      channelId: "UCgGjBqZZtAjxfpGSba7d6ww",
      note: "Only mention Minecraft videos. Skip anything else he posts.",
    },
  ] satisfies YouTubeChannel[],

  podcasts: [
    { name: "No Such Thing As A Fish", feed: "https://audioboom.com/channels/2399216.rss" },
    { name: "Off Protocol", feed: "https://atproto.com/off-protocol/rss.xml" },
    { name: "The Tim Ferriss Show", feed: "https://rss.art19.com/tim-ferriss-show" },
    { name: "Syntax", feed: "https://feeds.megaphone.fm/FSI1483080183" },
    { name: "InsideAIR (RAF)", feed: "https://rss.libsyn.com/shows/311696/destinations/2504855.xml" },
    { name: "How I AI", feed: "https://anchor.fm/s/1035b1568/podcast/rss" },
    { name: "Lenny's Podcast", feed: "https://api.substack.com/feed/podcast/10845.rss" },
  ] satisfies Podcast[],

  blogs: [
    {
      name: "Simon Willison",
      feed: "https://simonwillison.net/atom/everything/",
      host: "simonwillison.net",
      note:
        "Brief the interesting posts. Release notes and posts about his own projects (tagged datasette, llm " +
        "or sqlite-utils) get one line at most, or skip them.",
    },
  ] satisfies Blog[],

  /** Dan Q's copies of the BBC feeds, with sport taken out. */
  bbcFeeds: {
    UK: "https://bbc-feeds.danq.dev/uk-no-sports.xml",
    World: "https://bbc-feeds.danq.dev/world-no-sports.xml",
    Technology: "https://bbc-feeds.danq.dev/technology-no-sports.xml",
  },
  techmemeFeed: "https://www.techmeme.com/feed.xml",

  bluesky: {
    /**
     * Search terms per topic. Search doesn't support OR, so each term is its own query; quotes
     * search for a phrase. Avoid terms that mean something else too: "claude" finds Monet and
     * "bluesky" finds people saying good morning.
     */
    topics: {
      AI: ["anthropic", "openai", "llm", '"claude code"'],
      "WebDev and CSS": ["css", "webdev", '"web dev"'],
      "atproto and Bluesky": ["atproto", '"at protocol"', "pds"],
    } as Record<string, string[]>,
    postsPerTopic: 8,
    minLikes: 10,
  },
};
