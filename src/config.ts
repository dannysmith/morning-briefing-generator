/**
 * What the briefing covers. The generator reads all of it. The skill build also reads the
 * sources' names and notes, so the morning planning skill knows each source and how to treat it.
 * To follow a new channel, podcast or blog, add one entry here.
 */

/** A source as the skill sees it: a name, and optionally how to treat its items. */
export type Source = { name: string; note?: string }
export type YouTubeChannel = Source & { channelId: string }
/** `appleId` is the number at the end of the show's Apple Podcasts URL. */
export type Podcast = Source & { appleId: number }
/** `host` is the only host the blog's item links may point to. */
export type Blog = Source & { feed: string; host: string }
/** Where a Bluesky topic's posts come from: a custom feed or a list (by AT URI), or a search term. */
export type BlueskySource = { feed: string } | { list: string } | { search: string }

export const config = {
  location: { name: 'London', latitude: 51.5072, longitude: -0.1276, timeZone: 'Europe/London' },
  tides: { place: 'London Bridge', feed: 'https://www.tidetimes.org.uk/london-bridge-tower-pier-tide-times.rss' },

  /**
   * How many hours back an item still counts as new, per section. The papers review goes up
   * between about 23:30 and 03:00 and is updated until about 06:30, so 18 hours catches today's
   * at 04:47 but never yesterday's.
   */
  windowHours: { youtube: 48, podcasts: 72, blogs: 24, news: 24, papers: 18, bluesky: 24 },

  youtube: [
    {
      name: 'Theo (t3.gg)',
      channelId: 'UCbRP3c757lWg9M-U7TyEkXA',
      note: 'Say what each video is about. Danny may not watch it.',
    },
    { name: 'Alec Steele', channelId: 'UCWizIdwZdmr43zfxlCktmNw', note: 'Danny watches every one.' },
    { name: 'Colin Furze', channelId: 'UCp68_FLety0O-n9QU6phsgw', note: 'Posts rarely, so always mention a new one.' },
    {
      name: 'Pixlriffs',
      channelId: 'UCgGjBqZZtAjxfpGSba7d6ww',
      note: 'Only mention Minecraft videos. Skip anything else he posts.',
    },
  ] satisfies YouTubeChannel[],

  /**
   * Read through Apple's podcast lookup rather than each show's own feed: one host, a few KB
   * per show, and it works from GitHub's runners, which Substack blocks.
   */
  podcasts: [
    { name: 'No Such Thing As A Fish', appleId: 840986946 },
    { name: 'Off Protocol', appleId: 6810931896 },
    { name: 'The Tim Ferriss Show', appleId: 863897795 },
    { name: 'Syntax', appleId: 1253186678 },
    { name: 'InsideAIR (RAF)', appleId: 1546397262 },
    { name: 'How I AI', appleId: 1809663079 },
    { name: "Lenny's Podcast", appleId: 1627920305 },
  ] satisfies Podcast[],

  blogs: [
    {
      name: 'Simon Willison',
      feed: 'https://simonwillison.net/atom/everything/',
      host: 'simonwillison.net',
      note:
        'Brief the interesting posts. Release notes and posts about his own projects (tagged datasette, llm ' +
        'or sqlite-utils) get one line between them at most, or skip them.',
    },
  ] satisfies Blog[],

  bbc: {
    /** The BBC's top stories, in front-page order: the ranking for the news section. */
    frontPage: 'https://feeds.bbci.co.uk/news/rss.xml',
    /** Dan Q's copies of the section feeds, with sport taken out, for headlines not on the front page. */
    sections: {
      UK: 'https://bbc-feeds.danq.dev/uk-no-sports.xml',
      World: 'https://bbc-feeds.danq.dev/world-no-sports.xml',
      Technology: 'https://bbc-feeds.danq.dev/technology-no-sports.xml',
    },
    /** "The Papers": a daily review of the national newspapers' front pages, out by about 06:30. */
    papers: 'https://feeds.bbci.co.uk/news/topics/cpml2v678pxt/rss.xml',
  },

  /** Techmeme's homepage lists its top stories in rank order. Its RSS feed has no ranking. */
  techmeme: { homepage: 'https://www.techmeme.com/', stories: 5 },

  bluesky: {
    /**
     * Where each topic's posts come from. A feed or list that Danny curates works best. For
     * search, each term is its own query (search doesn't support OR), quotes search for a
     * phrase, and terms with other meanings are noise: "claude" finds Monet.
     */
    topics: {
      // Danny's own "AI" list on Bluesky: add people to it in the app.
      AI: [{ list: 'at://did:plc:aes3lokiqtv63fk62nwnjeuf/app.bsky.graph.list/3lth5xes65u2y' }],
      'WebDev and CSS': [{ search: 'css' }, { search: 'webdev' }, { search: '"web dev"' }],
      // mackuba.eu's atproto feed.
      'atproto and Bluesky': [{ feed: 'at://did:plc:oio4hkxaop4ao4wz2pp3f4cr/app.bsky.feed.generator/atproto' }],
    } satisfies Record<string, BlueskySource[]>,
    postsPerTopic: 8,
    minLikes: 5,
    /** At most this many pages of 100 posts from each feed or list, newest first. They load one after another. */
    maxPages: 6,
  },
}
