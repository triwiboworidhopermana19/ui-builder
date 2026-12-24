import * as v from 'valibot'

const orderRequestKeyPattern = /^[\da-f-]{36}$/i
const browserOrderKeyPattern = /^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i

const checkoutDigestPattern = /^[a-f0-9]{64}$/

export const orderRequestKeySchema = v.pipe(v.string(), v.regex(orderRequestKeyPattern))

export const checkoutRetryKeySchema = v.pipe(v.string(), v.regex(browserOrderKeyPattern))

const savedCheckoutAttemptSchema = v.pipe(
  v.string(),
  v.parseJson(),
  v.object({
    signature: v.pipe(v.string(), v.regex(checkoutDigestPattern)),
    key: checkoutRetryKeySchema,
  }),
)

export function readSavedCheckoutAttempt(source: string | null) {
  const result = v.safeParse(savedCheckoutAttemptSchema, source, { abortEarly: true })

  if (result.success) {
    return result.output
  }
}

export function createCheckoutRetryKey() {
  if (typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID()
  }

  const hex = Array.from(crypto.getRandomValues(new Uint8Array(16)), (byte) =>
    byte.toString(16).padStart(2, '0'),
  ).join('')

  return [
    hex.slice(0, 8),
    hex.slice(8, 12),
    hex.slice(12, 16),
    hex.slice(16, 20),
    hex.slice(20),
  ].join('-')
}
