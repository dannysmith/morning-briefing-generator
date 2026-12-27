/**
 * A Cloudflare Worker that starts the Morning Briefing Action on time. GitHub runs its own
 * scheduled workflows hours late, but one started through the API runs straight away.
 * The time is in `wrangler.jsonc`.
 */
const DISPATCH_URL =
  'https://api.github.com/repos/dannysmith/morning-briefing-generator/actions/workflows/morning-briefing.yml/dispatches'

interface Env {
  /** Fine-grained token for this repository only, with "Actions: read and write". */
  GITHUB_TOKEN: string
}

export default {
  async scheduled(_controller: unknown, env: Env): Promise<void> {
    const response = await fetch(DISPATCH_URL, {
      method: 'POST',
      headers: {
        Accept: 'application/vnd.github+json',
        Authorization: `Bearer ${env.GITHUB_TOKEN}`,
        'Content-Type': 'application/json',
        // GitHub rejects requests without a User-Agent.
        'User-Agent': 'morning-briefing-trigger',
        'X-GitHub-Api-Version': '2022-11-28',
      },
      body: JSON.stringify({ ref: 'main' }),
    })
    // Throwing marks the run as failed in Cloudflare's Cron Events.
    if (!response.ok) throw new Error(`GitHub returned ${response.status}: ${await response.text()}`)
    console.log('Started the Morning Briefing workflow')
  },
}
