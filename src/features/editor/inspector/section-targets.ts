import type { LayoutNode } from '@ui-builder/core/layout'

export function collectSectionTargets(nodes: readonly LayoutNode[]) {
  const targets = new Map<string, { name: string; count: number }>()

  function visit(layers: readonly LayoutNode[]) {
    for (const node of layers) {
      if (node.type !== 'container') {
        continue
      }

      const anchor = node.props.sectionAnchor
      if (anchor) {
        const target = targets.get(anchor)

        if (target) {
          target.count += 1
        } else {
          targets.set(anchor, { name: node.name || node.props.text, count: 1 })
        }
      }

      visit(node.children)
    }
  }

  visit(nodes)

  return targets
}
