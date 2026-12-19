import { config } from '../config.ts'

/** The parts of `date` on the briefing's clock (London), as strings. */
function partsOf(date: Date) {
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone: config.location.timeZone,
    weekday: 'short',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  }).formatToParts(date)
  return Object.fromEntries(parts.map((part) => [part.type, part.value]))
}

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']

/** `2026-12-19`, the London date. */
export function londonDate(date: Date): string {
  const { year, month, day } = partsOf(date)
  return `${year}-${month}-${day}`
}

/** `Sat 19 Dec 04:47`, London time. Used for every item, so times read the same whenever the file is read. */
export function londonTime(date: Date): string {
  const { weekday, month, day, hour, minute } = partsOf(date)
  return `${weekday} ${Number(day)} ${MONTHS[Number(month) - 1]} ${hour}:${minute}`
}

/** `Saturday 19 December 2026`, the London date in words. */
export function londonDay(date: Date): string {
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone: config.location.timeZone,
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).formatToParts(date)
  const { weekday, day, month, year } = Object.fromEntries(parts.map((part) => [part.type, part.value]))
  return `${weekday} ${day} ${month} ${year}`
}

/** Whether `date` is within the `hours` before `now`. Future and invalid dates don't count. */
export function isWithinHours(date: Date, hours: number, now: Date): boolean {
  const age = now.getTime() - date.getTime()
  return age >= 0 && age <= hours * 3_600_000
}

/** Sorts items newest first: `items.sort(newestFirst)`. */
export function newestFirst(a: { published: Date }, b: { published: Date }): number {
  return b.published.getTime() - a.published.getTime()
}
