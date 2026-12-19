import { config, type BlueskySource } from '../config.ts'
import { cleanText, looksLikeInjection } from '../utils/clean.ts'
import { fetchJson } from '../utils/fetch.ts'
import { gather, type Gathered } from '../utils/feed.ts'

/** `name` is the author's display name, or "" if they haven't set one: easier to say aloud than a handle. */
export type BuzzPost = { name: string; handle: string; likes: number; text: string; link: string }
export type BuzzTopic = { topic: string; posts: BuzzPost[] }

/** A post as the AppView returns it, with only the fields we use. */
export type PostView = {
  uri: string
  author: { handle: string; displayName?: string }
  record: { text?: string; reply?: unknown }
  likeCount?: number
  indexedAt: string
}

type FeedResponse = { feed: { post: PostView; reason?: unknown }[]; cursor?: string }

/**
 * The most-liked recent Bluesky posts for each configured topic: what people are talking about.
 * Everything comes from Bluesky's public AppView, which works without signing in. Only
 * top-level posts count. Each post appears once overall, and each author once per topic.
 */
export async function fetchBuzz(now: Date): Promise<Gathered<BuzzTopic>> {
  const since = new Date(now.getTime() - config.windowHours.bluesky * 3_600_000)
  const topics = Object.entries(config.bluesky.topics).map(([name, sources]) => ({ name, sources }))
  const gathered = await gather(topics, async ({ name, sources }) => {
    const views = (await Promise.all(sources.map((source) => sourcePosts(source, since)))).flat()
    return [{ topic: name, posts: buzzPosts(views, since).sort((a, b) => b.likes - a.likes) }]
  })

  const seen = new Set<string>()
  for (const topic of gathered.items) {
    const authors = new Set<string>()
    const kept: BuzzPost[] = []
    for (const post of topic.posts) {
      if (kept.length === config.bluesky.postsPerTopic) break
      if (seen.has(post.link) || authors.has(post.handle)) continue
      seen.add(post.link)
      authors.add(post.handle)
      kept.push(post)
    }
    topic.posts = kept
  }
  return gathered
}

/** Posts from one source: a search, or a feed or list read page by page, newest first. */
async function sourcePosts(source: BlueskySource, since: Date): Promise<PostView[]> {
  if ('search' in source) {
    const params = new URLSearchParams({
      q: source.search,
      sort: 'top',
      since: since.toISOString(),
      lang: 'en',
      limit: '25',
    })
    // Search is refused on public.api.bsky.app but allowed on api.bsky.app.
    return (await fetchJson<{ posts: PostView[] }>(`https://api.bsky.app/xrpc/app.bsky.feed.searchPosts?${params}`))
      .posts
  }

  const [method, key, uri] = 'feed' in source ? ['getFeed', 'feed', source.feed] : ['getListFeed', 'list', source.list]
  const posts: PostView[] = []
  let cursor: string | undefined
  for (let page = 0; page < config.bluesky.maxPages; page++) {
    const params = new URLSearchParams({ [key]: uri, limit: '100', ...(cursor ? { cursor } : {}) })
    const response = await fetchJson<FeedResponse>(`https://public.api.bsky.app/xrpc/app.bsky.feed.${method}?${params}`)
    // Items with a `reason` are reposts.
    const batch = response.feed.filter((item) => !item.reason).map((item) => item.post)
    posts.push(...batch)
    cursor = response.cursor
    if (!cursor || batch.some((post) => new Date(post.indexedAt) < since)) break
  }
  return posts
}

/** The recent top-level posts with enough likes, cleaned, with links built from their AT URIs. */
export function buzzPosts(views: PostView[], since: Date): BuzzPost[] {
  return views.flatMap((view) => {
    const likes = view.likeCount ?? 0
    const text = cleanText(view.record.text, 280)
    const name = cleanText(view.author.displayName, 60)
    const author = postAuthor(view.uri, view.author.handle)
    if (view.record.reply || new Date(view.indexedAt) < since || likes < config.bluesky.minLikes) return []
    if (!text || !author) return []
    if (looksLikeInjection(text) || looksLikeInjection(name)) {
      console.warn(`Dropped a Bluesky post by ${author.profile} that reads like instructions`)
      return []
    }
    return [
      {
        name,
        handle: author.profile,
        likes,
        text,
        link: `https://bsky.app/profile/${author.profile}/post/${author.rkey}`,
      },
    ]
  })
}

/**
 * Who to credit a post to and its record key, from its AT URI. The profile is the handle, or
 * the DID if the handle doesn't look like a domain. Undefined if the URI isn't a post's.
 */
export function postAuthor(uri: string, handle: string): { profile: string; rkey: string } | undefined {
  const match = uri.match(/^at:\/\/(did:[a-z0-9]+:[a-z0-9._:-]+)\/app\.bsky\.feed\.post\/([a-z0-9]+)$/i)
  if (!match) return undefined
  const validHandle = /^[a-z0-9-]+(\.[a-z0-9-]+)+$/i.test(handle) && handle !== 'handle.invalid'
  return { profile: validHandle ? handle : match[1], rkey: match[2] }
}
