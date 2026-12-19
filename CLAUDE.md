# morning-briefing-generator

Generates `dailybriefs/latest.md`, the data file Danny's morning planning skill reads. `README.md` says what it covers, and `src/config.ts` holds every source.

## Development

- Run `bun test` and `bun run check` before committing.
- `bun run generate` writes into `dailybriefs/` under the current directory, and the GitHub Action commits those files. To try it locally without touching them, run it from a scratch directory: `cd <scratch dir> && bun <repo>/src/index.ts`.
- In the agent sandbox, a run needs these hosts: api.open-meteo.com, www.tidetimes.org.uk, api.coingecko.com, www.youtube.com, audioboom.com, atproto.com, rss.art19.com, feeds.megaphone.fm, rss.libsyn.com, anchor.fm, api.substack.com, simonwillison.net, bbc-feeds.danq.dev, www.techmeme.com and api.bsky.app.

## Tasks

Task docs live in `docs/tasks-todo/task-N-name.md`, and move to `docs/tasks-done/task-YYYY-MM-DD-N-name.md` when finished. The gitignored `docs/tasks-todo/temporary/` holds working files.
