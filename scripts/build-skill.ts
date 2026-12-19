/**
 * Builds the morning planning skill for upload to claude.ai. Fills the {{SOURCES}} placeholder
 * in skill/SKILL.template.md from src/config.ts, then writes dist/morning-planning/SKILL.md and
 * dist/morning-planning.zip, with the folder at the zip's root as claude.ai expects.
 */
import { mkdirSync, rmSync } from 'node:fs'
import { skillSources } from '../src/skill.ts'

const template = await Bun.file('skill/SKILL.template.md').text()
if (!template.includes('{{SOURCES}}')) throw new Error('skill/SKILL.template.md has lost its {{SOURCES}} placeholder')

rmSync('dist/morning-planning', { recursive: true, force: true })
rmSync('dist/morning-planning.zip', { force: true })
mkdirSync('dist/morning-planning', { recursive: true })
await Bun.write(
  'dist/morning-planning/SKILL.md',
  template.replace('{{SOURCES}}', () => skillSources()),
)

const zip = Bun.spawnSync(['zip', '-r', '-X', 'morning-planning.zip', 'morning-planning'], { cwd: 'dist' })
if (!zip.success) throw new Error(`zip failed: ${zip.stderr.toString()}`)
console.log('Wrote dist/morning-planning/SKILL.md and dist/morning-planning.zip')
