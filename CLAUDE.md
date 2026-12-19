# morning-briefing-generator

Generates `dailybriefs/latest.md`, the data file Danny's morning planning skill reads. `README.md` says what it covers, and `src/config.ts` holds every source.

## Development

- Run `bun run check` before committing: it type-checks, lints (oxlint), checks formatting (oxfmt) and runs the tests. `bun run format` formats everything.
- The skill's text is `skill/SKILL.template.md`. `bun run build:skill` fills its `{{SOURCES}}` placeholder from `src/config.ts` and zips it into `dist/` for upload.
- `bun run generate` writes into `dailybriefs/` under the current directory, and the GitHub Action commits those files. To try it locally without touching them, run it from a scratch directory: `cd <scratch dir> && bun <repo>/src/index.ts`.
- In the agent sandbox, a run needs these hosts: api.open-meteo.com, www.tidetimes.org.uk, api.coingecko.com, www.youtube.com, itunes.apple.com, simonwillison.net, feeds.bbci.co.uk, bbc-feeds.danq.dev, www.bbc.co.uk, www.techmeme.com, api.bsky.app and public.api.bsky.app.
- In the sandbox, Python's urllib cuts off large Bluesky responses (a page of 50 posts is about 440 KB). Bun's fetch and curl are fine.

## Tasks

Task docs live in `docs/tasks-todo/task-N-name.md`, and move to `docs/tasks-done/task-YYYY-MM-DD-N-name.md` when finished. The gitignored `docs/tasks-todo/temporary/` holds working files.
