import type { ExtensionComponentKey } from './extensions.ts'
import {
  generalComponentDefinitions,
  starterComponentDefinitions,
} from './component-definition-generic.ts'
import {
  componentCategories,
  type ComponentCategory,
  type ComponentDefinition,
} from './component-definition-types.ts'

export { componentCategories, type ComponentCategory }

export const componentDefinitions = {
  ...starterComponentDefinitions,
  ...generalComponentDefinitions,
} satisfies Record<string, ComponentDefinition>

type BuiltInComponents = typeof componentDefinitions
export type BuiltInComponentKey = keyof BuiltInComponents
// eslint-disable-next-line @typescript-eslint/no-empty-object-type -- Feature packages declare their component keys here.
export interface InstalledComponentKeys {}

interface RegisteredComponents extends BuiltInComponents, InstalledComponentKeys {}

export type ComponentKey = keyof RegisteredComponents | ExtensionComponentKey

export function isComponentKey(key: string): key is BuiltInComponentKey {
  return Object.hasOwn(componentDefinitions, key)
}
