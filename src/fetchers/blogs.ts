import { config, type Blog } from '../config.ts'
import { cleanText, linkOn, unlessInjection } from '../utils/clean.ts'
import { fetchText } from '../utils/fetch.ts'
import { categoryNames, gather, recentItems, type Gathered } from '../utils/feed.ts'
import { newestFirst } from '../utils/time.ts'

export type Post = { blog: string; title: string; published: Date; link: string; tags: string[]; excerpt: string }

/** New posts from every configured blog, newest first. */
export async function fetchPosts(now: Date): Promise<Gathered<Post>> {
  const gathered = await gather(config.blogs, async (blog) => parsePosts(await fetchText(blog.feed), blog, now))
  gathered.items.sort(newestFirst)
  return gathered
}

async function parsePosts(xml: string, blog: Blog, now: Date): Promise<Post[]> {
  return (await recentItems(xml, config.windowHours.blogs, now)).flatMap(({ item, published }) => {
    const link = linkOn(item.link, blog.host)
    if (!link) return []
    const title = cleanText(item.title, 150)
    // Atom feeds put the post in `summary`. Simon's often opens with the title again.
    const summary = cleanText(item.summary ?? item.content, 280 + title.length)
    const excerpt = cleanText(summary.startsWith(title) ? summary.slice(title.length) : summary, 280)
    return [
      {
        blog: blog.name,
        title,
        published,
        link,
        tags: categoryNames(item).map((tag) => cleanText(tag, 40)),
        excerpt: unlessInjection(excerpt, blog.name),
      },
    ]
  })
}
