import type { InjectionKey, Ref } from 'vue'
import type { ArrivalFilter, PageArrival } from '@ui-builder/core/pageArrival'

export function scrollToSection(
  source: HTMLElement,
  anchor: string,
  beforeScroll?: (target: HTMLElement) => void,
) {
  const document = source.ownerDocument
  const instance = source.closest('[data-reusable-instance]')

  function findAnchor(scope: ParentNode) {
    return Array.from(scope.querySelectorAll<HTMLElement>('[data-section-anchor]')).find(
      (section) => section.dataset.sectionAnchor === anchor,
    )
  }

  const target = (instance && findAnchor(instance)) || findAnchor(document)
  const viewport = document.defaultView

  if (!target || !viewport) {
    return
  }

  beforeScroll?.(target)

  const reduceMotion = viewport.matchMedia('(prefers-reduced-motion: reduce)').matches
  const margin = Number.parseFloat(viewport.getComputedStyle(target).scrollMarginBlockStart) || 0
  const top = viewport.scrollY + target.getBoundingClientRect().top - margin

  target.focus({ preventScroll: true })
  viewport.scrollTo({ top, behavior: reduceMotion ? 'instant' : 'smooth' })
}

export interface SearchTarget {
  query: Ref<string>
  category?: Ref<string>
}

export interface PageRuntime {
  preview: Ref<boolean>
  href: (pageId: string, arrival?: PageArrival) => string | undefined
  navigate: (pageId: string, arrival?: PageArrival) => void
  arrivalFilter: Readonly<Ref<ArrivalFilter | undefined>>
  isCurrent: (pageId: string) => boolean
  back: () => void
  searchTargets: Map<string, SearchTarget>
  product: Ref<string | undefined>
  productHref: (slug: string) => string | undefined
  openProduct: (slug: string, trigger: HTMLElement) => void
  closeProduct: (collection?: string) => void
}

export function isPlainLinkClick(event: MouseEvent) {
  return event.button === 0 && !event.metaKey && !event.ctrlKey && !event.altKey && !event.shiftKey
}

export const pageRuntimeKey: InjectionKey<PageRuntime> = Symbol('page runtime')
