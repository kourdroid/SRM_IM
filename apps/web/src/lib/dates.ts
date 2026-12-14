import { APP_TIME_ZONE } from "@/lib/format"

const DAY_MS = 86_400_000
const DAY_PATTERN = /^\d{4}-\d{2}-\d{2}$/
const zonedFormatter = new Intl.DateTimeFormat("en-US", {
  timeZone: APP_TIME_ZONE,
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
  second: "2-digit",
  hourCycle: "h23",
})

/** Parses YYYY-MM-DD as a UTC instant, rejecting impossible calendar dates. */
function parseDay(day: string): number | null {
  if (!DAY_PATTERN.test(day)) return null
  const instant = Date.parse(`${day}T00:00:00Z`)
  if (!Number.isFinite(instant) || new Date(instant).toISOString().slice(0, 10) !== day) return null
  return instant
}

/** Returns the ISO instant of local midnight in APP_TIME_ZONE for the calendar day given as a UTC instant. */
function zonedMidnight(dayInstant: number): string {
  let instant = dayInstant
  for (let pass = 0; pass < 3; pass += 1) {
    const parts: Record<string, string> = Object.fromEntries(
      zonedFormatter.formatToParts(new Date(instant)).map((part) => [part.type, part.value]),
    )
    const displayed = Date.UTC(
      Number(parts.year),
      Number(parts.month) - 1,
      Number(parts.day),
      Number(parts.hour),
      Number(parts.minute),
      Number(parts.second),
    )
    const next = instant + dayInstant - displayed
    if (next === instant) break
    instant = next
  }
  return new Date(instant).toISOString()
}

/** Half-open [start, end) instants covering the inclusive day range, or null when the range is invalid. */
export function reportDateRange(startDate: string, endDate: string): { start: string; end: string } | null {
  const start = parseDay(startDate)
  const end = parseDay(endDate)
  if (start === null || end === null || end < start) return null
  return { start: zonedMidnight(start), end: zonedMidnight(end + DAY_MS) }
}

/** Number of calendar days in the inclusive range, or null when the range is invalid. */
export function reportDayCount(startDate: string, endDate: string): number | null {
  const start = parseDay(startDate)
  const end = parseDay(endDate)
  if (start === null || end === null || end < start) return null
  return Math.round((end - start) / DAY_MS) + 1
}

const dayKeyFormatter = new Intl.DateTimeFormat("en-US", {
  timeZone: APP_TIME_ZONE,
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
})

/** Returns the calendar day of an instant in Africa/Casablanca as YYYY-MM-DD, or "" for an invalid date. */
export function dayKey(value: Date | string | number): string {
  const date = value instanceof Date ? value : new Date(value)
  if (Number.isNaN(date.getTime())) return ""
  const parts = dayKeyFormatter.formatToParts(date)
  const part = (type: Intl.DateTimeFormatPartTypes) => parts.find((item) => item.type === type)?.value ?? ""
  return `${part("year")}-${part("month")}-${part("day")}`
}

/** Moves a YYYY-MM-DD key by a number of calendar days. Uses UTC arithmetic, so DST never shifts a day. */
export function shiftDayKey(key: string, days: number): string {
  const [year, month, day] = key.split("-").map(Number)
  return new Date(Date.UTC(year, month - 1, day + days)).toISOString().slice(0, 10)
}
