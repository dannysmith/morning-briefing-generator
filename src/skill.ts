import { config, type Source } from './config.ts'

/**
 * The "Sources and how to treat them" section of the morning planning skill, built from the
 * config so the skill and the generator always agree on what's followed. The fallback URLs are
 * there for when the briefing is stale: web fetch accepts URLs that appear in the skill.
 */
export function skillSources(): string {
  const source = ({ name, note }: Source) => `- ${name}${note ? `: ${note}` : ''}`
  return [
    'YouTube channels (the briefing already leaves out Shorts):',
    '',
    ...config.youtube.map(source),
    '',
    'Podcasts:',
    '',
    ...config.podcasts.map(source),
    '',
    'Blogs:',
    '',
    ...config.blogs.map(source),
    '',
    `Bluesky topics: ${Object.keys(config.bluesky.topics).join(', ')}.`,
    '',
    'Fallback sources, for when the briefing is stale:',
    '',
    `- BBC front page, in the BBC's order: ${config.bbc.frontPage}`,
    ...config.blogs.map((blog) => `- ${blog.name}: ${blog.feed}`),
  ].join('\n')
}
