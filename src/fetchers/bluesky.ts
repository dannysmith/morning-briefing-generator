import { config } from "../config.ts";
import { cleanText, looksLikeInjection } from "../utils/clean.ts";
import { fetchJson } from "../utils/fetch.ts";
import { gather, type Gathered } from "../utils/feed.ts";

export type BuzzPost = { handle: string; likes: number; text: string; link: string };
export type BuzzTopic = { topic: string; posts: BuzzPost[] };

type SearchPostsResponse = {
  posts: { uri: string; author: { handle: string }; record: { text?: string }; likeCount?: number }[];
};

/**
 * The most-liked recent Bluesky posts for each configured topic: what people are talking about.
 * Uses the public AppView's search, which works without signing in. A post that turns up under
 * two topics is listed under the first.
 */
export async function fetchBuzz(now: Date): Promise<Gathered<BuzzTopic>> {
  const since = new Date(now.getTime() - config.windowHours.bluesky * 3_600_000).toISOString();
  const topics = Object.entries(config.bluesky.topics).map(([name, terms]) => ({ name, terms }));
  const gathered = await gather(topics, async ({ name, terms }) => {
    const results = await Promise.all(terms.map((term) => searchPosts(term, since)));
    return [{ topic: name, posts: results.flat().sort((a, b) => b.likes - a.likes) }];
  });

  // Several terms can find the same post, and one author's thread can fill a topic, so keep each
  // post once overall and one post per author in each topic.
  const seen = new Set<string>();
  for (const topic of gathered.items) {
    const authors = new Set<string>();
    const kept: BuzzPost[] = [];
    for (const post of topic.posts) {
      if (kept.length === config.bluesky.postsPerTopic) break;
      if (seen.has(post.link) || authors.has(post.handle)) continue;
      seen.add(post.link);
      authors.add(post.handle);
      kept.push(post);
    }
    topic.posts = kept;
  }
  return gathered;
}

async function searchPosts(term: string, since: string): Promise<BuzzPost[]> {
  const params = new URLSearchParams({ q: term, sort: "top", since, lang: "en", limit: "25" });
  const { posts } = await fetchJson<SearchPostsResponse>(`https://api.bsky.app/xrpc/app.bsky.feed.searchPosts?${params}`);
  return posts.flatMap((post) => {
    const likes = post.likeCount ?? 0;
    const text = cleanText(post.record.text, 280);
    const author = postAuthor(post.uri, post.author.handle);
    if (likes < config.bluesky.minLikes || !text || !author) return [];
    if (looksLikeInjection(text)) {
      console.warn(`Dropped a Bluesky post about "${term}" that reads like instructions`);
      return [];
    }
    return [{ handle: author.profile, likes, text, link: `https://bsky.app/profile/${author.profile}/post/${author.rkey}` }];
  });
}

/**
 * Who to credit a post to and its record key, from its AT URI. The profile is the handle, or
 * the DID if the handle doesn't look like a domain. Undefined if the URI isn't a post's.
 */
export function postAuthor(uri: string, handle: string): { profile: string; rkey: string } | undefined {
  const match = uri.match(/^at:\/\/(did:[a-z0-9]+:[a-z0-9._:-]+)\/app\.bsky\.feed\.post\/([a-z0-9]+)$/i);
  if (!match) return undefined;
  const validHandle = /^[a-z0-9-]+(\.[a-z0-9-]+)+$/i.test(handle) && handle !== "handle.invalid";
  return { profile: validHandle ? handle : match[1], rkey: match[2] };
}
