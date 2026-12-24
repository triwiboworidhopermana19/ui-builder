import type { ArrivalFilter, BrowserInputs } from '../runtime/types.ts'

export const browserInputs: BrowserInputs
export function readPageArrival(params: URLSearchParams): {
  collection?: string
  filter?: ArrivalFilter
}
