import { config, type YouTubeChannel } from '../config.ts'
import { cleanText, firstLine, unlessInjection } from '../utils/clean.ts'
import { fetchText } from '../utils/fetch.ts'
import { gather, parseFeed, publishedAt, type Gathered } from '../utils/feed.ts'
import { isWithinHours } from '../utils/time.ts'

export type Video = { channel: string; title: string; published: Date; link: string; summary: string }

/** New videos from every configured channel, newest first. Shorts are left out. */
export async function fetchVideos(now: Date): Promise<Gathered<Video>> {
  const gathered = await gather(config.youtube, async (channel) =>
    parseVideos(
      await fetchText(`https://www.youtube.com/feeds/videos.xml?channel_id=${channel.channelId}`),
      channel,
      now,
    ),
  )
  gathered.items.sort((a, b) => b.published.getTime() - a.published.getTime())
  return gathered
}

/** A channel feed's videos from within the YouTube window, without Shorts. */
export async function parseVideos(xml: string, channel: YouTubeChannel, now: Date): Promise<Video[]> {
  const videos: Video[] = []
  for (const item of await parseFeed(xml)) {
    const published = publishedAt(item)
    if (!published || !isWithinHours(published, config.windowHours.youtube, now)) continue
    if (item.link?.includes('/shorts/') || !/^[\w-]{11}$/.test(item.videoId ?? '')) continue

    videos.push({
      channel: channel.name,
      title: cleanText(item.title, 150),
      published,
      link: `https://www.youtube.com/watch?v=${item.videoId}`,
      summary: unlessInjection(firstLine(item.mediaGroup?.['media:description']?.[0], 200), channel.name),
    })
  }
  return videos
}
