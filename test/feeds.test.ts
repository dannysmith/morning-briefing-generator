import { describe, expect, test } from "bun:test";
import { postAuthor } from "../src/fetchers/bluesky.ts";
import { formatDuration } from "../src/fetchers/podcasts.ts";
import { parseVideos } from "../src/fetchers/youtube.ts";
import { closeFeed } from "../src/utils/fetch.ts";
import { parseFeed } from "../src/utils/feed.ts";

const now = new Date("2026-12-19T05:00:00Z");

/** A YouTube channel feed entry, as the real feed lays it out. */
const entry = (videoId: string, link: string, published: string, description = "") => `
  <entry>
    <yt:videoId>${videoId}</yt:videoId>
    <title>Video ${videoId}</title>
    <link rel="alternate" href="${link}"/>
    <published>${published}</published>
    <media:group><media:description>${description}</media:description></media:group>
  </entry>`;

const channelFeed = (...entries: string[]) => `<?xml version="1.0" encoding="UTF-8"?>
<feed xmlns:yt="http://www.youtube.com/xml/schemas/2015" xmlns:media="http://search.yahoo.com/mrss/" xmlns="http://www.w3.org/2005/Atom">
  <title>Channel</title>${entries.join("")}
</feed>`;

describe("parseVideos", () => {
  test("keeps recent videos, drops Shorts and older ones, and builds its own links", async () => {
    const xml = channelFeed(
      entry("aaaaaaaaaaa", "https://www.youtube.com/watch?v=aaaaaaaaaaa", "2026-12-18T13:00:00+00:00", "\nThe summary\nSponsor"),
      entry("bbbbbbbbbbb", "https://www.youtube.com/shorts/bbbbbbbbbbb", "2026-12-18T14:00:00+00:00"),
      entry("ccccccccccc", "https://www.youtube.com/watch?v=ccccccccccc", "2026-12-14T13:00:00+00:00"),
    );
    const videos = await parseVideos(xml, { name: "Theo", channelId: "x" }, now);
    expect(videos).toEqual([
      {
        channel: "Theo",
        title: "Video aaaaaaaaaaa",
        published: new Date("2026-12-18T13:00:00Z"),
        link: "https://www.youtube.com/watch?v=aaaaaaaaaaa",
        summary: "The summary",
      },
    ]);
  });
});

test("closeFeed cuts a partial podcast feed after its last whole item so it still parses", async () => {
  const head = `<rss version="2.0"><channel><title>Show</title><item><title>One</title></item><item><title>Two</title></item><item><title>Thr`;
  const items = await parseFeed(closeFeed(head));
  expect(items.map((item) => item.title)).toEqual(["One", "Two"]);
});

test("formatDuration reads seconds and clock times", () => {
  expect(formatDuration("3578")).toBe("1 h 0 min");
  expect(formatDuration("34:21")).toBe("34 min");
  expect(formatDuration("02:25:34")).toBe("2 h 26 min");
  expect(formatDuration(undefined)).toBe("");
  expect(formatDuration("about an hour")).toBe("");
});

describe("postAuthor", () => {
  const uri = "at://did:plc:gotnvwkr56ibs33l4hwgfoet/app.bsky.feed.post/3n4w55tncrs2h";

  test("credits the handle and finds the record key", () => {
    expect(postAuthor(uri, "jdp.extropian.net")).toEqual({ profile: "jdp.extropian.net", rkey: "3n4w55tncrs2h" });
  });

  test("falls back to the DID when the handle doesn't look like a domain", () => {
    expect(postAuthor(uri, "handle.invalid")?.profile).toBe("did:plc:gotnvwkr56ibs33l4hwgfoet");
    expect(postAuthor(uri, "](https://evil.example)")?.profile).toBe("did:plc:gotnvwkr56ibs33l4hwgfoet");
  });

  test("refuses URIs that aren't posts", () => {
    expect(postAuthor("at://did:plc:abc/app.bsky.feed.like/xyz", "a.bsky.social")).toBeUndefined();
  });
});
