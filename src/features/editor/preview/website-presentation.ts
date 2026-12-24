import type { LayoutNode } from '@ui-builder/core/layout'

export interface WebsitePresentation {
  selector: string
  styles: string
  mount: (root: HTMLElement, signal: AbortSignal, editing: boolean) => void
  matchesCanvas?: (nodes: readonly LayoutNode[]) => boolean
}
