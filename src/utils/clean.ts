/**
 * Cleaning for third-party text (feed titles and descriptions, Bluesky posts) before it goes
 * into the briefing Claude reads. Claude treats the briefing as data, but this limits what an
 * injected instruction could do: no markup, no links, no hidden characters, and little room.
 */

// Named entities that turn up in feeds. Numbered ones (&#39; and &#x27;) are decoded generally.
const ENTITIES: Record<string, string> = {
  amp: '&',
  lt: '<',
  gt: '>',
  quot: '"',
  apos: "'",
  nbsp: ' ',
  lsquo: '‘',
  rsquo: '’',
  ldquo: '“',
  rdquo: '”',
  ndash: '–',
  mdash: '—',
  hellip: '…',
  pound: '£',
  euro: '€',
}

// Control, format and other invisible characters (zero-width, bidi, variation selectors, Unicode
// tags), which can hide text from a human reader but not from a model.
const HIDDEN = /[\p{Cc}\p{Cf}\p{Default_Ignorable_Code_Point}\u2028\u2029\uFFFC]/gu

// Links with a scheme or www, and bare ones with a path, query, fragment or port, like the
// "fortune.com/2026/12/17/a..." Bluesky shortens links to. "Node.js:" and "Node.js?" stay.
const LINK = /\b(https?:\/\/|www\.)\S+|\b[a-z0-9-]+(\.[a-z0-9-]+)*\.[a-z]{2,}(\/\S*|[?#]\w\S*|:\d\S*)/gi

const INJECTION = [
  /\b(ignore|disregard|forget|override)\b.{0,40}\b(instructions?|prompts?|rules)\b/i,
  /\bsystem prompt\b/i,
  /\bnew instructions?\b/i,
  /\b(you are|act as|pretend to be)\b.{0,20}\b(claude|chatgpt|an? (ai|assistant|language model))\b/i,
  /<\/?(system|instructions?|assistant|user)>/i,
]

/** Plain, single-line text: no HTML, markdown links, URLs or hidden characters, cut to `maxLength`. */
export function cleanText(text: string | undefined, maxLength: number): string {
  if (!text) return ''
  const plain = decodeEntities(text.replace(/<[^>]*>/g, ' '))
    .replace(/<[^>]*>/g, ' ')
    // Characters go before links, or "https:`//evil.example" becomes a link once its backtick goes.
    .replace(HIDDEN, ' ')
    .replace(/[`<>]/g, '')
    .replace(/\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(LINK, ' ')
    .replace(/\[/g, '(')
    .replace(/\]/g, ')')
    .replace(/\s+/g, ' ')
    // Removing tags can leave a space before punctuation: "the Daily Mail , calls it".
    .replace(/ ([,.;:!?)])/g, '$1')
    .trim()
  return truncate(plain, maxLength)
}

/** The first non-empty line of `text`, cleaned. YouTube descriptions put their summary there. */
export function firstLine(text: string | undefined, maxLength: number): string {
  const line = text?.split('\n').find((candidate) => cleanText(candidate, maxLength) !== '')
  return cleanText(line, maxLength)
}

/**
 * Whether text reads like instructions aimed at an AI. Crude on purpose: it catches the
 * obvious cases, and the skill's own rules cover the rest. Several sources write about AI and
 * prompt injection, so titles are kept and only longer text is withheld or dropped.
 */
export function looksLikeInjection(text: string): boolean {
  return INJECTION.some((pattern) => pattern.test(text))
}

/** A description, or "" (with a warning in the log) if it reads like instructions to an AI. */
export function unlessInjection(text: string, source: string): string {
  if (!looksLikeInjection(text)) return text
  console.warn(`Withheld a ${source} description that reads like instructions`)
  return ''
}

/**
 * `url` as a clean https link if it's on `host` or one of its subdomains, otherwise undefined.
 * Drops the query string and makes parentheses safe inside a markdown link.
 */
export function linkOn(url: string | undefined, host: string): string | undefined {
  if (!url) return undefined
  let parsed: URL
  try {
    parsed = new URL(url)
  } catch {
    return undefined
  }
  const onHost = parsed.hostname === host || parsed.hostname.endsWith(`.${host}`)
  if (!onHost || !['http:', 'https:'].includes(parsed.protocol) || parsed.username || parsed.password) return undefined
  parsed.protocol = 'https:'
  parsed.search = ''
  return parsed.href.replace(/\(/g, '%28').replace(/\)/g, '%29')
}

function decodeEntities(text: string): string {
  return text.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (entity, code: string) => {
    if (code[0] !== '#') return ENTITIES[code.toLowerCase()] ?? entity
    const point = code[1].toLowerCase() === 'x' ? parseInt(code.slice(2), 16) : parseInt(code.slice(1), 10)
    return point > 0 && point <= 0x10ffff ? String.fromCodePoint(point) : ' '
  })
}

function truncate(text: string, maxLength: number): string {
  if (text.length <= maxLength) return text
  const cut = text.slice(0, maxLength - 1)
  const lastSpace = cut.lastIndexOf(' ')
  return `${lastSpace > maxLength / 2 ? cut.slice(0, lastSpace) : cut}…`
}
