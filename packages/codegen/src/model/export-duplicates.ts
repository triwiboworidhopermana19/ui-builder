import type { ExtensionRegistry } from '@ui-builder/core'
import { componentDefinitions, isComponentKey } from '@ui-builder/core/componentDefinitions'
import type { LayoutNode } from '@ui-builder/core/layout'
import type { ExportModel, ExportPage, ExportProjectPreparation } from './document.ts'

type ExportComponent = ExportModel['components'][string]
export type DuplicateLayers = Map<string, Map<string, LayoutNode>>

export function recordDuplicateLayer(groups: DuplicateLayers, page: ExportPage, layer: LayoutNode) {
  if (!layer.duplicateGroupId || layer.reusableComponentId || page.sharedIds.includes(layer.id)) {
    return
  }

  const componentId = `duplicate:${layer.duplicateGroupId}`
  const group = groups.get(componentId) ?? new Map<string, LayoutNode>()

  group.set(layer.id, layer)
  groups.set(componentId, group)
}

export function collectDuplicateComponents(
  groups: DuplicateLayers,
  extensions?: ExtensionRegistry,
  componentLabel?: ExportProjectPreparation['componentLabel'],
) {
  const components = new Map<string, ExportComponent>()

  for (const [componentId, group] of groups) {
    const root = group.values().next().value

    if (!root || group.size < 2) {
      continue
    }

    const { type } = root
    let registryLabel: string | undefined

    if (isComponentKey(type)) {
      registryLabel = componentDefinitions[type].label
    } else {
      registryLabel = extensions?.get(type)?.label
    }

    const name = root.name || componentLabel?.(type) || registryLabel || type

    components.set(componentId, { name, root })
  }

  return components
}
