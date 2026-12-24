export const recordDateStyles = {
  shortMonth: 'Dec 31, 2026',
  longMonth: 'December 31, 2026',
  dayFirst: '31/12/2026',
  monthFirst: '12/31/2026',
  iso: '2026-12-31',
} as const

export type RecordDateStyle = keyof typeof recordDateStyles

export type RecordDisplayFormat =
  | { kind: 'currency'; currency: string; units: 'minor' | 'major' }
  | { kind: 'date'; style: RecordDateStyle }
export type RecordFormat = 'usdCents' | 'date' | RecordDisplayFormat

const currencyFormatters = new Map<string, Intl.NumberFormat>()

const shortDate = monthDateFormatter('short')
const longDate = monthDateFormatter('long')

function monthDateFormatter(month: 'short' | 'long') {
  return new Intl.DateTimeFormat('en-US', {
    month,
    day: 'numeric',
    year: 'numeric',
    timeZone: 'UTC',
  })
}

export function resolveRecordFormat(format?: RecordFormat): RecordDisplayFormat | undefined {
  if (format === 'usdCents') {
    return { kind: 'currency', currency: 'USD', units: 'minor' }
  }

  if (format === 'date') {
    return { kind: 'date', style: 'shortMonth' }
  }

  return format
}

function currencyFormatter(currency: string) {
  const existing = currencyFormatters.get(currency)

  if (existing) {
    return existing
  }

  const formatter = new Intl.NumberFormat('en-US', { style: 'currency', currency })

  currencyFormatters.set(currency, formatter)

  return formatter
}

function formatCurrency(
  amount: number,
  format: Extract<RecordDisplayFormat, { kind: 'currency' }>,
) {
  const formatter = currencyFormatter(format.currency)
  const places = formatter.resolvedOptions().maximumFractionDigits ?? 0

  if (format.units === 'major' || places === 0) {
    return formatter.format(amount)
  }

  const scale = 10 ** places
  const fraction = String(Math.abs(amount % scale)).padStart(places, '0')

  const whole = (amount - (amount % scale)) / scale

  return formatter
    .formatToParts(amount < 0 && whole === 0 ? -0 : whole)
    .map((part) => (part.type === 'fraction' ? fraction : part.value))
    .join('')
}

function formatDate(value: string, style: RecordDateStyle) {
  if (style === 'iso' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return value
  }

  const parsed = new Date(value + 'T00:00:00Z')

  if (!Number.isFinite(parsed.getTime()) || !parsed.toISOString().startsWith(value + 'T')) {
    return value
  }

  if (style === 'shortMonth') {
    return shortDate.format(parsed)
  }

  if (style === 'longMonth') {
    return longDate.format(parsed)
  }

  const [year, month, day] = value.split('-')

  return style === 'dayFirst' ? `${day}/${month}/${year}` : `${month}/${day}/${year}`
}

export function formatRecordValue(
  value: string | number | boolean | null | undefined,
  format?: RecordFormat,
): string {
  if (value == null) {
    return '—'
  }

  if (typeof value === 'boolean') {
    return value ? 'Yes' : 'No'
  }

  const display = resolveRecordFormat(format)

  if (display?.kind === 'currency' && /^-?\d+$/.test(String(value))) {
    const amount = Number(value)

    if (Number.isSafeInteger(amount)) {
      return formatCurrency(amount, display)
    }
  }

  if (display?.kind === 'date' && typeof value === 'string') {
    return formatDate(value, display.style)
  }

  return String(value)
}
