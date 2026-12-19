/**
 * Generates the morning briefing data: fetches every section in parallel, then writes
 * `dailybriefs/YYYY-MM-DD.md` and `dailybriefs/latest.md`, which the morning planning skill
 * reads. A section that fails is marked unavailable rather than stopping the rest. If every
 * section fails, nothing is written, so the skill sees yesterday's file as stale.
 */
import { mkdirSync, writeFileSync } from 'node:fs'
import { fetchBitcoin } from './fetchers/bitcoin.ts'
import { fetchPosts } from './fetchers/blogs.ts'
import { fetchBuzz } from './fetchers/bluesky.ts'
import { fetchBbc, fetchPapers, fetchTechmeme } from './fetchers/news.ts'
import { fetchEpisodes } from './fetchers/podcasts.ts'
import { fetchTides } from './fetchers/tides.ts'
import { fetchWeather } from './fetchers/weather.ts'
import { fetchVideos } from './fetchers/youtube.ts'
import { formatBriefing, type Briefing } from './format.ts'
import { londonDate } from './utils/time.ts'

const now = new Date()
const [weather, tides, bitcoin, papers, bbc, techmeme, posts, videos, episodes, buzz] = await Promise.allSettled([
  fetchWeather(),
  fetchTides(),
  fetchBitcoin(),
  fetchPapers(now),
  fetchBbc(now),
  fetchTechmeme(),
  fetchPosts(now),
  fetchVideos(now),
  fetchEpisodes(now),
  fetchBuzz(now),
])
const briefing: Briefing = {
  generated: now,
  weather,
  tides,
  bitcoin,
  papers,
  bbc,
  techmeme,
  posts,
  videos,
  episodes,
  buzz,
}

const sections = Object.entries(briefing).filter(([name]) => name !== 'generated') as [
  string,
  PromiseSettledResult<unknown>,
][]
for (const [name, result] of sections) {
  console.log(`${name}: ${result.status === 'fulfilled' ? 'ok' : `failed (${(result.reason as Error).message})`}`)
}
if (sections.every(([, result]) => result.status === 'rejected')) {
  console.error("Every section failed, so the briefing wasn't written.")
  process.exit(1)
}

const markdown = formatBriefing(briefing)
mkdirSync('dailybriefs', { recursive: true })
writeFileSync(`dailybriefs/${londonDate(now)}.md`, markdown)
writeFileSync('dailybriefs/latest.md', markdown)
console.log(`Wrote dailybriefs/${londonDate(now)}.md and dailybriefs/latest.md`)
