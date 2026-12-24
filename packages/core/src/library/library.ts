import type { ComponentKey } from '../components/component-definitions.ts'
import { validateLayout } from '../layout/layout.ts'
import type { BlockTemplateNode } from '../layout/layout-types.ts'

export type { BlockTemplateNode } from '../layout/layout-types.ts'

export interface BlockTemplate {
  label: string
  description: string
  root: BlockTemplateNode
}

export type LibraryView = 'components' | 'blocks' | 'reusable'

export type LibraryItem =
  | { kind: 'component'; key: ComponentKey }
  | { kind: 'block'; key: string }
  | { kind: 'reusable'; key: string }

export function createBlockNode(
  template: BlockTemplateNode,
  createId: () => string,
  decodeLayout = validateLayout,
) {
  function instantiate(node: BlockTemplateNode): unknown {
    const copy = { ...node, id: createId() }

    return node.type === 'container' ? { ...copy, children: node.children.map(instantiate) } : copy
  }

  return decodeLayout({ version: 1, nodes: [instantiate(template)] })?.nodes[0]
}
