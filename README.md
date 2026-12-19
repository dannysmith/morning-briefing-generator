# Morning Briefing Generator

Gathers the data for my morning planning skill into `dailybriefs/latest.md`: weather, tides, Bitcoin, new YouTube videos, podcast episodes and blog posts, BBC and Techmeme headlines, and the most-liked Bluesky posts on a few topics. A GitHub Action runs it at 04:47 UTC each day.

The skill reads that one file with curl, so it stays quick on every surface, voice included. The generator does the mechanical work (what's new, what's in the window) and the skill does the judgement (which news matters, what to say about each item). Third-party text is cleaned before it goes in the file: no HTML, links, hidden characters or long passages, and descriptions that read like instructions to an AI are withheld.

## Configuration

Everything the briefing covers is in `src/config.ts`: the location, the time window for each section, the YouTube channels, podcasts and blogs, the news feeds and the Bluesky search terms. To follow something new, add an entry there. A source's `note` tells the skill how to treat its items.

## Running

```sh
bun install
bun run generate   # writes dailybriefs/YYYY-MM-DD.md and dailybriefs/latest.md
bun test
bun run check      # type-check
```

The Action runs `bun run generate` and commits the result. Run it by hand from the Actions tab with "Run workflow".
