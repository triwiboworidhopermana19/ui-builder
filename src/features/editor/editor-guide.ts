import type { LibraryItem } from '@ui-builder/project-preset/library'

export type LibraryGuideItem = Extract<LibraryItem, { kind: 'component' | 'block' }>

export type EditorGuideTarget = (
  | { kind: 'library'; item: LibraryGuideItem }
  | { kind: 'control'; control: string }
  | { kind: 'reuse'; control: 'reuse-page-sections' | 'reuse-components' }
  | { kind: 'project-checks' }
  | { kind: 'layer'; layerId: string; tab?: 'content' | 'design' | 'actions'; control?: string }
) & { instruction?: string }

export function highlightGuideControl(control?: HTMLElement | null) {
  if (!control) {
    return
  }

  let disclosure = control.closest('details')

  while (disclosure) {
    disclosure.open = true
    disclosure = disclosure.parentElement?.closest('details') ?? null
  }

  control.dataset.guideHighlight = 'true'
  control.addEventListener('blur', () => delete control.dataset.guideHighlight, { once: true })
  control.focus({ preventScroll: true })

  requestAnimationFrame(() => {
    if (document.activeElement === control) {
      control.scrollIntoView({ block: 'center', inline: 'nearest', behavior: 'instant' })
    }
  })
}
