import * as v from 'valibot'

const fields = {
  name: { label: 'Full name', autocomplete: 'name', max: 100, errorLabel: 'name' },
  email: { label: 'Email', autocomplete: 'email', max: 254, errorLabel: 'email address' },
  address: {
    label: 'Street address',
    autocomplete: 'street-address',
    max: 180,
    errorLabel: 'street address',
  },
  city: { label: 'City', autocomplete: 'address-level2', max: 100, errorLabel: 'city' },
  postalCode: {
    label: 'Postal code',
    autocomplete: 'postal-code',
    max: 25,
    errorLabel: 'postal code',
  },
} as const

type DeliveryField = keyof typeof fields

const fieldKeys = Object.keys(fields) as DeliveryField[]

export const deliveryFields = fieldKeys.map((key) => ({ key, ...fields[key] }))

export const deliveryLocationFields = [
  { key: 'city', ...fields.city },
  { key: 'postalCode', ...fields.postalCode },
] as const

const deliveryLocationSchema = v.object({
  city: v.optional(v.pipe(v.string(), v.trim(), v.maxLength(fields.city.max)), ''),
  postalCode: v.optional(v.pipe(v.string(), v.trim(), v.maxLength(fields.postalCode.max)), ''),
})

export type DeliveryLocation = v.InferOutput<typeof deliveryLocationSchema>

export function readDeliveryLocation(input: unknown): DeliveryLocation | undefined {
  const result = v.safeParse(deliveryLocationSchema, input)
  if (result.success) return result.output
}

export function deliveryLocationLabel({ city, postalCode }: DeliveryLocation) {
  return [city, postalCode].filter(Boolean).join(', ')
}

export function createDeliveryLocationStore(key: string) {
  let location: DeliveryLocation = { city: '', postalCode: '' }

  return {
    read() {
      try {
        const saved: unknown = JSON.parse(sessionStorage.getItem(key) ?? '{}')
        location = readDeliveryLocation(saved) ?? { city: '', postalCode: '' }
      } catch {
        // Use the current selection if browser storage is unavailable.
      }
      return location
    },
    write(input: unknown) {
      const selected = readDeliveryLocation(input)
      if (!selected) return

      location = selected
      try {
        if (selected.city || selected.postalCode) {
          sessionStorage.setItem(key, JSON.stringify(selected))
        } else {
          sessionStorage.removeItem(key)
        }
      } catch {
        // The mounted storefront can still use the current selection.
      }
      return selected
    },
  }
}

const deliveryEmailPattern = /^[^\s@]+@[^\s@][^\s@.]*\.[^\s@]+$/

function requiredDeliveryText(field: DeliveryField) {
  return v.pipe(v.string(), v.trim(), v.nonEmpty(), v.maxLength(fields[field].max))
}

export const deliverySchema = v.object({
  name: requiredDeliveryText('name'),
  email: v.pipe(requiredDeliveryText('email'), v.regex(deliveryEmailPattern)),
  address: requiredDeliveryText('address'),
  city: requiredDeliveryText('city'),
  postalCode: requiredDeliveryText('postalCode'),
})

export type Delivery = v.InferOutput<typeof deliverySchema>

export function validateDelivery(input: unknown) {
  const result = v.safeParse(deliverySchema, input)

  if (result.success) {
    return { success: true, delivery: result.output } as const
  }

  const issueKeys = result.issues.map((issue) => issue.path?.[0]?.key)

  const field = issueKeys.includes('email')
    ? 'email'
    : (fieldKeys.find((key) => issueKeys.includes(key)) ?? 'email')

  return { success: false, field, message: `Enter a valid ${fields[field].errorLabel}.` } as const
}
