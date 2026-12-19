import { expect, test } from 'bun:test'
import { config, type Source } from '../src/config.ts'
import { skillSources } from '../src/skill.ts'

test('the skill template still has its sources placeholder', async () => {
  expect(await Bun.file('skill/SKILL.template.md').text()).toContain('{{SOURCES}}')
})

test('skillSources lists every configured source with its note, and the fallback feeds', () => {
  const sources = skillSources()
  const all: Source[] = [...config.youtube, ...config.podcasts, ...config.blogs]
  for (const { name, note } of all) {
    expect(sources).toContain(note ? `- ${name}: ${note}` : `- ${name}`)
  }
  expect(sources).toContain(config.bbc.frontPage)
  for (const blog of config.blogs) expect(sources).toContain(blog.feed)
})
