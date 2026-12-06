// "unsafe_intersection" -> "Unsafe intersection"
export const formatLabel = (value: string): string => {
  const spaced = value.replace(/_/g, " ")
  return spaced.charAt(0).toUpperCase() + spaced.slice(1)
}

const RELATIVE_UNITS: [Intl.RelativeTimeFormatUnit, number][] = [
  ["year", 31_536_000],
  ["month", 2_592_000],
  ["day", 86_400],
  ["hour", 3_600],
  ["minute", 60],
]

// ISO timestamp -> "2 days ago", "yesterday", "now" (in the browser's language)
export const formatRelativeDate = (value: string, now: number = Date.now()): string => {
  const seconds = Math.round((new Date(value).getTime() - now) / 1000)
  const formatter = new Intl.RelativeTimeFormat(undefined, { numeric: "auto" })
  for (const [unit, size] of RELATIVE_UNITS) {
    if (Math.abs(seconds) >= size) return formatter.format(Math.round(seconds / size), unit)
  }
  return formatter.format(0, "second")
}

// ISO timestamp from the API -> readable local date and time
export const formatDate = (value: string): string => new Date(value).toLocaleString()

// ISO timestamp -> date only, such as "1 December 2026"
export const formatDay = (value: string): string =>
  new Date(value).toLocaleDateString(undefined, { year: "numeric", month: "long", day: "numeric" })
