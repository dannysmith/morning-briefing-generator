# Morning Briefing Generator

Gathers the data for my morning planning skill into `dailybriefs/latest.md`: weather, tides, Bitcoin, the BBC's review of the newspaper front pages, the BBC front page in order, Techmeme's top stories ranked, new YouTube videos, podcast episodes and blog posts, and the most-liked Bluesky posts from feeds, lists and searches on a few topics. A GitHub Action runs it each day, started at 04:47 UTC by a small Cloudflare Worker.

The skill reads that one file with curl, so it stays quick on every surface, voice included. The generator does the mechanical work (what's new, what's in the window) and the skill does the judgement (which news matters, what to say about each item). Third-party text is cleaned before it goes in the file: no HTML, links, hidden characters or long passages, and descriptions that read like instructions to an AI are withheld.

## Configuration

Everything the briefing covers is in `src/config.ts`: the location, the time window for each section, the YouTube channels, podcasts (by Apple Podcasts ID) and blogs, the news sources, and the Bluesky feeds, lists and search terms for each topic. To follow something new, add an entry there. A source's `note` tells the skill how to treat its items. The Bluesky AI topic reads my own "AI" list, so adding someone to that list in the Bluesky app adds them here.

## The skill

`skill/SKILL.template.md` is the morning planning skill. `bun run build:skill` fills in its "Sources" section from `src/config.ts` and writes `dist/morning-planning.zip`, ready to upload on claude.ai under Customize → Skills. Rebuild and re-upload after changing the template or the sources. Only the `{{SOURCES}}` placeholder is generated, so the rest of the template can be edited freely.

## Running

```sh
bun install
bun run generate      # writes dailybriefs/YYYY-MM-DD.md and dailybriefs/latest.md
bun run build:skill   # writes dist/morning-planning.zip
bun run check         # types, lint, formatting and tests
bun run format
```

The Action runs `bun run generate` and commits the result. Run it by hand from the Actions tab with "Run workflow".

## The schedule

GitHub starts scheduled workflows hours late, so the Cloudflare Worker in `worker/` starts the Action at 04:47 UTC through GitHub's API. The Action's own schedule is a backup, and does nothing if today's briefing already exists.

The Worker needs a `GITHUB_TOKEN` secret: a [fine-grained token](https://github.com/settings/personal-access-tokens/new) for this repository only, with "Actions: Read and write". When the token expires, the briefing goes back to arriving late, and the Worker's Cron Events in the Cloudflare dashboard show the failures. To deploy it, or to replace the token:

```sh
cd worker
bunx wrangler secret put GITHUB_TOKEN   # paste the token when asked
bunx wrangler deploy
```
