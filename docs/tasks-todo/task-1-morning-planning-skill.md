# Task: Morning planning skill and briefing generator

An account-level Claude skill for morning and daily planning that works everywhere Danny uses Claude, fed by this repo's GitHub Action. The Action does the mechanical "is there anything new?" checks, and the skill does the judgement: picking news, briefing posts, summarising the buzz and coaching.

**Status, 19 Dec 2026:** the generator, the Day Log changes and the skill are built, pushed and live. The skill is uploaded to Danny's account, and a trial run in Claude Code produced a good briefing. What's left is the review below, and a real morning's use.

## Left to do

### Review

Both reviews were done on 19 Dec by fresh subagents, and their main claims were checked by hand.

- [x] Security review of this repo, the skill and the Day Log. No secrets in either repo, and the Day Log's sign-in, sync routes and note window are sound. Fixed here:
  - the cleaner removes stray characters before links, so a split-up link can't be rebuilt, and it catches links with a query, fragment or port
  - Bluesky display names get the same injection check as posts
  - the skill says what it may do (read, and write two daily-note entries), counts calendar events as untrusted, and never writes to the calendar
  - the Action's third-party actions are pinned to commits, dev tools aren't installed there, and `bunfig.toml` skips packages published in the last day
  - `.claude/settings.local.json` is no longer tracked
- [x] GitHub tokens in claude.ai chats: Anthropic's docs say the variables hold a placeholder, and a proxy adds the real credential only for repositories attached to the session. That fits `api.github.com` returning 403 in Phase 1.
- [x] Efficiency review. Bluesky now loads 100 posts a page instead of 50, which takes a run from about 8 seconds to 5. The job has a 10-minute timeout.
- [x] Day Log fixes from the security review, deployed 19 Dec (`e236a13` in `~/dev/dailynote-claude`): connecting now asks first, and entries can't contain images or HTML. Checked live.
- [x] The old `personal:morning` skill is gone from the marketplace plugin (v1.5.0), and the README in `~/dev/claude-account-skills` says where this skill lives.

### Danny

- [ ] Block the Google Calendar connector's write tools on claude.ai (create, update, delete and respond), because an invite can email text to anyone.
- [ ] Re-upload `dist/morning-planning.zip`: the skill's rules changed after the security review.
- [ ] Try the skill for real in a morning, on claude.ai and in voice mode. Does it trigger without being named? How long before it starts talking? Is the voice briefing really about a minute? Then fix what's rough.
- [ ] Delete the `#test` entries from the 17 and 18 Dec notes. The skill reads them as real plans.
- [ ] Then move this doc to `docs/tasks-done/`.

## How it works

1. **The Action** runs `bun run generate` at 04:47 UTC and commits `dailybriefs/latest.md`, plus a dated copy. It's early enough to be ready before Danny plans, and the odd minute avoids the queue of jobs scheduled on the hour.
2. **The skill** (`skill/SKILL.template.md`) curls that file, reads today's and tomorrow's calendar events and the last three daily notes, gives one briefing, then coaches a plan and writes it to the daily note.
3. **The Day Log connector** (`~/dev/dailynote-claude`) reads and writes the daily note. `read_recent_notes` returns up to a week of notes, read-only. The window is `RECENT_DAYS` in the worker's `wrangler.jsonc`.

`src/config.ts` is the one list of sources. The generator reads it, and `bun run build:skill` puts the source names and notes into the skill and zips it for upload. After changing the config or the template, rebuild and re-upload.

## Decisions

- **Mechanical work goes in the generator, judgement in the skill.** Time windows, Shorts, dedupe and cleaning are code. Which news matters, only mentioning Pixlriffs' Minecraft videos, and skipping Simon's release notes are the skill's job, guided by each source's `note`.
- **A briefing is stale after 24 hours.** The skill then falls back to a web search for the weather, and web fetch for the BBC front page and Simon's feed, and says what it skipped. Allowlisting a dozen feed hosts on claude.ai instead was rejected, because that setting covers the whole account.
- **claude.ai's network setting stays on its default.** curl can reach `raw.githubusercontent.com`, which is all the skill needs.
- **Untrusted text is cleaned in the generator and treated as data by the skill.** The generator strips markup, links and hidden characters, caps lengths, keeps only links on expected hosts, and withholds descriptions that read like instructions. Titles stay, because Simon and Theo cover prompt injection. The skill never acts on fetched text, and flags anything suspicious.
- **Calendars are looked up by name,** because this repo is public and one calendar ID is Danny's email.
- **The Day Log stays append-only.** If it ever needs more than that, it may only change entries the connector created.
- **No separate voice version.** The skill has a length budget (about 400 words on screen, about a minute by voice) and a few rules for speaking.
- **Coaching** follows the old skill for now, and we'll iterate after real use.

## Worth knowing

**claude.ai** (tested 18 Dec on web, desktop, phone and voice, which all behave the same):
- Every surface runs the same cloud session with Bash, web search, web fetch, skills and connectors. Skills need "Code execution" on.
- curl reaches `raw.githubusercontent.com`. `github.com/…/raw` and `api.github.com` return 403, and most other hosts are blocked.
- Web fetch opens URLs that appear in the skill, but often returns a copy that's hours old. It refuses Open-Meteo (robots.txt), so the weather has to come from the generator.
- Skills upload as a ZIP with one folder, named after the skill, at its root. They sync to Claude Code when a session starts.
- A chat can't link to itself: no variable or instruction gives its URL.

**Sources:**
- The BBC's front-page feed is in front-page order, and it has no "most read" feed. "The Papers" has its own topic feed. The review goes up between about 23:30 and 03:00, so an 18-hour window catches today's and never yesterday's.
- Techmeme's RSS feed has no ranking, so the generator reads the homepage, which is in rank order and lists the other outlets covering each story.
- Podcasts come from Apple's lookup API, because Substack blocks GitHub's runners and some feeds are 30 MB.
- Bluesky search works on `api.bsky.app` but returns 403 on `public.api.bsky.app`. Feeds and lists work on either without signing in, except personalised feeds like For You. Small curated lists give the best signal. Keyword search mostly shows Bluesky's general mood.

## Later

- Iterate on the coaching after real use.
- Better Bluesky sources: grow the AI list, make a WebDev/CSS list or find a good feed, and maybe an atproto list.
- More blogs: one entry each in `src/config.ts`.
