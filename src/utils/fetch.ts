const USER_AGENT = "morning-briefing-generator (+https://github.com/dannysmith/morning-briefing-generator)";

/** Fetches `url`, throwing on a non-2xx status or once `timeoutMs` has passed. */
async function fetchOk(url: string, timeoutMs = 20_000): Promise<Response> {
  const response = await fetch(url, { headers: { "User-Agent": USER_AGENT }, signal: AbortSignal.timeout(timeoutMs) });
  if (!response.ok) throw new Error(`${new URL(url).host} returned ${response.status}`);
  return response;
}

export async function fetchText(url: string): Promise<string> {
  return (await fetchOk(url)).text();
}

export async function fetchJson<T>(url: string): Promise<T> {
  return (await (await fetchOk(url)).json()) as T;
}

/**
 * Downloads an RSS feed only until it holds `items` complete items, newest first. Podcast feeds
 * list every episode ever made (Tim Ferriss's is 30 MB), so the head is all we need.
 */
export async function fetchFeedHead(url: string, items: number): Promise<string> {
  const reader = (await fetchOk(url)).body!.getReader();
  const decoder = new TextDecoder();
  let text = "";
  while ((text.match(/<\/item>/g)?.length ?? 0) < items) {
    const { done, value } = await reader.read();
    if (done) return text;
    text += decoder.decode(value, { stream: true });
  }
  await reader.cancel();
  return closeFeed(text);
}

/** Cuts a partly downloaded RSS feed after its last complete item and closes it, so it parses. */
export function closeFeed(text: string): string {
  const end = text.lastIndexOf("</item>");
  return end === -1 ? text : `${text.slice(0, end + "</item>".length)}</channel></rss>`;
}
