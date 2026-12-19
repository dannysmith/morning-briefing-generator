const USER_AGENT = 'morning-briefing-generator (+https://github.com/dannysmith/morning-briefing-generator)'

/** Fetches `url`, throwing on a non-2xx status or once `timeoutMs` has passed. */
async function fetchOk(url: string, timeoutMs = 20_000): Promise<Response> {
  const response = await fetch(url, { headers: { 'User-Agent': USER_AGENT }, signal: AbortSignal.timeout(timeoutMs) })
  if (!response.ok) throw new Error(`${new URL(url).host} returned ${response.status}`)
  return response
}

export async function fetchText(url: string): Promise<string> {
  return (await fetchOk(url)).text()
}

export async function fetchJson<T>(url: string): Promise<T> {
  return (await (await fetchOk(url)).json()) as T
}

/** The message from a failed fetch or parse, whatever was thrown. */
export function errorMessage(reason: unknown): string {
  return reason instanceof Error ? reason.message : String(reason)
}
