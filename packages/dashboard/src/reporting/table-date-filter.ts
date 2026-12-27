export interface TableDateFilter {
  column: string
  from: string
  through: string
  statuses: string
  timeZone?: string
}

function calendarFormatter(timeZone: string) {
  const options = { year: 'numeric', month: '2-digit', day: '2-digit' } as const
  try {
    return new Intl.DateTimeFormat('en-CA', { ...options, timeZone })
  } catch {
    return new Intl.DateTimeFormat('en-CA', { ...options, timeZone: 'UTC' })
  }
}

function formatCalendarDate(formatter: Intl.DateTimeFormat, date: Date) {
  const parts = formatter.formatToParts(date)
  return ['year', 'month', 'day']
    .map((type) =>
      parts.find((part) => part.type === type)?.value.padStart(type === 'year' ? 4 : 2, '0'),
    )
    .join('-')
}

export function calendarDate(timeZone = 'UTC', now = new Date()) {
  return formatCalendarDate(calendarFormatter(timeZone), now)
}

const weeklyOptions = [
  { value: 'week', label: 'Next 1 week', weeks: 1 },
  { value: 'two-weeks', label: 'Next 2 weeks', weeks: 2 },
  { value: 'three-weeks', label: 'Next 3 weeks', weeks: 3 },
] as const

export function tableDateOptions(weeklyPresets?: boolean) {
  const options = weeklyPresets
    ? weeklyOptions
    : [
        { value: 'week', label: 'Next 7 days' },
        { value: 'custom', label: 'Custom date' },
      ]
  return [{ value: 'any', label: 'Any date' }, ...options]
}

export function tableDateCutoff(today: string, mode: string) {
  const preset = weeklyOptions.find(({ value }) => value === mode)
  return preset ? nextWeekDate(today, preset.weeks) : ''
}

export function nextWeekDate(today: string, weeks = 1) {
  const date = new Date(today + 'T00:00:00Z')
  date.setUTCDate(date.getUTCDate() + 7 * weeks)
  return date.toISOString().slice(0, 10)
}

const isoDate = /^\d{4}-\d{2}-\d{2}$/
const zonedTimestamp = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2}(\.\d+)?)?(Z|[+-]\d{2}:\d{2})$/

function isCalendarDate(value: string) {
  if (!isoDate.test(value)) {
    return false
  }

  const timestamp = Date.parse(value + 'T00:00:00Z')
  return Number.isFinite(timestamp) && new Date(timestamp).toISOString().slice(0, 10) === value
}

export function tableDateRangeError(from: string, through: string) {
  if (!isCalendarDate(from) || !isCalendarDate(through)) {
    return 'Enter a start date and an end date.'
  }

  return from > through ? 'End date must be on or after start date.' : ''
}

function rangeCalendarDate(value: string, formatter: Intl.DateTimeFormat) {
  if (isCalendarDate(value)) {
    return value
  }

  if (zonedTimestamp.test(value) && isCalendarDate(value.slice(0, 10))) {
    const timestamp = Date.parse(value)
    if (Number.isFinite(timestamp)) {
      return formatCalendarDate(formatter, new Date(timestamp))
    }
  }

  return ''
}

const normalized = (value: string) => value.trim().toLowerCase()

export function tableDateColumnIndex(headers: string[], column: string) {
  const name = normalized(column)
  return headers.findIndex((header) => normalized(header) === name)
}

export function tableDatePredicate(headers: string[], filter?: TableDateFilter) {
  if (!filter?.through) {
    return () => true
  }

  const { column, from, through, statuses, timeZone } = filter
  const formatter = timeZone === undefined ? undefined : calendarFormatter(timeZone)
  const dateIndex = tableDateColumnIndex(headers, column)
  const statusIndex = tableDateColumnIndex(headers, 'status')
  const allowed = statuses.split(',').map(normalized).filter(Boolean)

  return (row: string[]) => {
    const cell = row[dateIndex]?.trim() ?? ''
    const date = formatter ? rangeCalendarDate(cell, formatter) : cell
    const status = normalized(row[statusIndex] ?? '')
    return (
      isoDate.test(date) &&
      date >= from &&
      date <= through &&
      (!allowed.length || allowed.includes(status))
    )
  }
}
