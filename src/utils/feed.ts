import Parser from 'rss-parser'

import { errorMessage } from './fetch.ts'
import { isWithinHours } from './time.ts'

/**
 * Item fields rss-parser doesn't type or read by default: YouTube's video ID and media group,
 * Atom's `summary`, and categories.
 */
type ExtraFields = {
  videoId?: string
  mediaGroup?: { 'media:description'?: string[] }
  summary?: string
  /** Raw `<category>` elements: text in RSS, a `term` attribute in Atom. */
  categoryElements?: ({ _?: string; $?: { term?: string } } | string)[]
}

export type FeedItem = Parser.Item & ExtraFields

const parser = new Parser<object, ExtraFields>({
  customFields: {
    item: [
      ['yt:videoId', 'videoId'],
      ['media:group', 'mediaGroup'],
      ['category', 'categoryElements', { keepArray: true }],
    ],
  },
})

export async function parseFeed(xml: string): Promise<FeedItem[]> {
  return (await parser.parseString(xml)).items
}

/**
 * The feed's items published within the `hours` before `now`, in feed order, each with its
 * publication time. Items without a date the parser understands are left out.
 */
export async function recentItems(
  xml: string,
  hours: number,
  now: Date,
): Promise<{ item: FeedItem; published: Date }[]> {
  return (await parseFeed(xml)).flatMap((item) => {
    const published = new Date(item.isoDate ?? item.pubDate ?? '')
    return isWithinHours(published, hours, now) ? [{ item, published }] : []
  })
}

/** Category names, from RSS `<category>` text or Atom `term` attributes. */
export function categoryNames(item: FeedItem): string[] {
  return (item.categoryElements ?? [])
    .map((category) => (typeof category === 'string' ? category : (category.$?.term ?? category._)))
    .filter((name): name is string => Boolean(name))
}

/** Items gathered from several sources, plus the names of any that couldn't be fetched. */
export type Gathered<T> = { items: T[]; failed: string[] }

/** Fetches every source in parallel. A source that fails is named in `failed` rather than failing the lot. */
export async function gather<S extends { name: string }, T>(
  sources: S[],
  fetchItems: (source: S) => Promise<T[]>,
): Promise<Gathered<T>> {
  const results = await Promise.allSettled(sources.map(fetchItems))
  const gathered: Gathered<T> = { items: [], failed: [] }
  results.forEach((result, i) => {
    if (result.status === 'fulfilled') {
      gathered.items.push(...result.value)
    } else {
      console.error(`${sources[i].name}: ${errorMessage(result.reason)}`)
      gathered.failed.push(sources[i].name)
    }
  })
  return gathered
}
