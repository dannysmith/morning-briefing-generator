import { config, type Blog } from "../config.ts";
import { cleanText, linkOn, unlessInjection } from "../utils/clean.ts";
import { fetchText } from "../utils/fetch.ts";
import { categoryNames, gather, parseFeed, publishedAt, type Gathered } from "../utils/feed.ts";
import { isWithinHours } from "../utils/time.ts";

export type Post = { blog: string; title: string; published: Date; link: string; tags: string[]; excerpt: string };

/** New posts from every configured blog, newest first. */
export async function fetchPosts(now: Date): Promise<Gathered<Post>> {
  const gathered = await gather(config.blogs, async (blog) => parsePosts(await fetchText(blog.feed), blog, now));
  gathered.items.sort((a, b) => b.published.getTime() - a.published.getTime());
  return gathered;
}

async function parsePosts(xml: string, blog: Blog, now: Date): Promise<Post[]> {
  const posts: Post[] = [];
  for (const item of await parseFeed(xml)) {
    const published = publishedAt(item);
    const link = linkOn(item.link, blog.host);
    if (!published || !link || !isWithinHours(published, config.windowHours.blogs, now)) continue;
    const title = cleanText(item.title, 150);
    // Atom feeds put the post in `summary`, which rss-parser doesn't type. Simon's often opens
    // with the title again.
    const summary = cleanText((item as { summary?: string }).summary ?? item.content, 280 + title.length);
    const excerpt = cleanText(summary.startsWith(title) ? summary.slice(title.length) : summary, 280);
    posts.push({
      blog: blog.name,
      title,
      published,
      link,
      tags: categoryNames(item).map((tag) => cleanText(tag, 40)),
      excerpt: unlessInjection(excerpt, blog.name),
    });
  }
  return posts;
}
