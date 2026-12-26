import type { LayoutNode } from '@ui-builder/core/layout'
import type { BuilderProject } from '@ui-builder/project-preset'
import type { LibraryItem } from '@ui-builder/project-preset/library'

export type EditorGuideState = {
  project: BuilderProject
  pageId: string
  selectedNode?: LayoutNode
  previewPageId?: string
}

export type LibraryGuideItem = Extract<LibraryItem, { kind: 'component' | 'block' }>
export type ExportGuideControl = 'prepare-export' | 'download-export'

type LayerGuidePlacement = { tab?: 'content' | 'design' | 'actions'; control?: string }
export type LayerGuideTarget = LayerGuidePlacement &
  ({ kind: 'layer'; layerId: string } | { kind: 'selected-layer' })

export type EditorGuideTarget = (
  | { kind: 'library'; item: LibraryGuideItem }
  | { kind: 'control'; control: string }
  | { kind: 'reuse'; control: string }
  | { kind: 'project-checks' }
  | { kind: 'export-control'; control: ExportGuideControl }
  | LayerGuideTarget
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
