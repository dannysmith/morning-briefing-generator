import { config, type YouTubeChannel } from '../config.ts'
import { cleanText, firstLine, unlessInjection } from '../utils/clean.ts'
import { fetchText } from '../utils/fetch.ts'
import { gather, recentItems, type Gathered } from '../utils/feed.ts'
import { newestFirst } from '../utils/time.ts'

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
  gathered.items.sort(newestFirst)
  return gathered
}

/** A channel feed's videos from within the YouTube window, without Shorts. Links are built from the video ID. */
export async function parseVideos(xml: string, channel: YouTubeChannel, now: Date): Promise<Video[]> {
  return (await recentItems(xml, config.windowHours.youtube, now)).flatMap(({ item, published }) => {
    if (item.link?.includes('/shorts/') || !/^[\w-]{11}$/.test(item.videoId ?? '')) return []
    return [
      {
        channel: channel.name,
        title: cleanText(item.title, 150),
        published,
        link: `https://www.youtube.com/watch?v=${item.videoId}`,
        summary: unlessInjection(firstLine(item.mediaGroup?.['media:description']?.[0], 200), channel.name),
      },
    ]
  })
}
