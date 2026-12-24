import { isExtensionComponentKey, type ExtensionRegistry } from '@ui-builder/core'
import {
  parseLayoutJson as parseBasicLayout,
  validateLayout as validateBasicLayout,
} from '@ui-builder/core/layout'
import { validateLayoutNodes, type LayoutProfile } from '@ui-builder/core/layout'
import { shoppingBagButtonProps } from '@ui-builder/commerce/marketplaceLayers'
import { isComponentKey, readBlockProps } from '../components/component-definitions.ts'
import { readContainerStyle } from './container-style.ts'
import { expandLayoutComposites } from './composite-layers.ts'

export * from '@ui-builder/core/layout'

export const presetLayout: LayoutProfile = {
  readLayerProps(savedType, props, extensions) {
    const type = savedType === 'storeBag' ? 'button' : savedType
    if (!isComponentKey(type) && !isExtensionComponentKey(type)) return
    const input =
      savedType === 'storeBag' && typeof props.text === 'string'
        ? { ...shoppingBagButtonProps(props.text) }
        : props
    const parsed = readBlockProps(type, input, extensions)
    if (parsed) return { type, props: parsed }
  },
  readContainerStyle,
  expand(layout, ids, extensions) {
    return expandLayoutComposites(layout, ids, (nodes, ids) =>
      validateLayoutNodes(nodes, ids, extensions, presetLayout),
    )
  },
}

export function validateLayout(
  value: unknown,
  expandComposites = true,
  extensions?: ExtensionRegistry,
) {
  return validateBasicLayout(value, expandComposites, extensions, presetLayout)
}

export function parseLayoutJson(json: string, extensions?: ExtensionRegistry) {
  return parseBasicLayout(json, extensions, presetLayout)
}
