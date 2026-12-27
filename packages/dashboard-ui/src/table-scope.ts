import { computed, inject, onBeforeUnmount, type InjectionKey, type Ref } from 'vue'
import type { TableDateFilter } from '@ui-builder/dashboard/analyticsData'

export const tableSearchKey: InjectionKey<Ref<string>> = Symbol('table search')
export const tableDateFiltersKey: InjectionKey<Map<symbol, TableDateFilter>> =
  Symbol('table date filters')

export function useTableDateFilter() {
  const filters = inject(tableDateFiltersKey)
  if (!filters) {
    return
  }

  const id = Symbol('date filter')
  onBeforeUnmount(() => filters.delete(id))

  return computed({
    get: () => filters.get(id),
    set: (value: TableDateFilter | undefined) => {
      if (value) {
        filters.set(id, value)
      } else {
        filters.delete(id)
      }
    },
  })
}
