import {
  isExtensionComponentKey,
  type ExtensionComponentKey,
  type LayoutNode,
} from '@ui-builder/core'
import { type ElementNode, type MarkupNode, type element } from './markup.ts'

export interface WebExtensionRuntime {
  /** A JavaScript function expression accepting the runtime context. */
  html: string
  /** A TypeScript module exporting a default function accepting RuntimeContext. */
  vue: string
}

export interface WebExtensionComponent {
  render(context: {
    props: Readonly<LayoutNode['props']>
    element: typeof element
    asset(source: unknown): string | undefined
  }): ElementNode
  styles?: string
  runtime?: WebExtensionRuntime
}

export type WebExtensions = Readonly<Partial<Record<ExtensionComponentKey, WebExtensionComponent>>>
export type WebExtensionRuntimes = ReadonlyMap<ExtensionComponentKey, WebExtensionRuntime>

export function usedExtensionRuntimes(
  extensions: WebExtensionRuntimes,
  pages: readonly MarkupNode[],
) {
  const keys = new Set<ExtensionComponentKey>()

  function visit(node: MarkupNode) {
    if (typeof node === 'string') {
      return
    }

    const key = node.attrs['data-builder-extension']

    if (typeof key === 'string' && isExtensionComponentKey(key)) {
      keys.add(key)
    }

    node.children.forEach(visit)
  }

  pages.forEach(visit)

  return [...extensions].filter(([key]) => keys.has(key))
}
