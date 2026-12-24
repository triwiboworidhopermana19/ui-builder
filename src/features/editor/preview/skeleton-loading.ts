import { setSkeletonLoading } from '@ui-builder/export-web-shared/skeleton-loading'
import type { ObjectDirective } from 'vue'

export const vSkeletonLoading: ObjectDirective<HTMLElement, boolean> = {
  mounted(element, { value }) {
    setSkeletonLoading(element, value)
  },
  updated(element, { value }) {
    setSkeletonLoading(element, value)
  },
  beforeUnmount(element) {
    setSkeletonLoading(element, false)
  },
}
