import type { ExtensionRegistry } from '../components/extensions.ts'
import type { LayoutNode } from './layout-types.ts'

export function flattenLayoutNodes(nodes: LayoutNode[]): LayoutNode[] {
  return nodes.flatMap((node) =>
    node.type === 'container' ? [node, ...flattenLayoutNodes(node.children)] : [node],
  )
}

export function layerImageSources(layer: LayoutNode, extensions?: ExtensionRegistry): string[] {
  const fields = extensions?.get(layer.type)?.fields

  if (!fields) {
    return layer.props.imageSource ? [layer.props.imageSource] : []
  }

  return fields.flatMap((field) => {
    const source = layer.props[field.key]
    return field.control === 'image-source' && typeof source === 'string' && source ? [source] : []
  })
}
