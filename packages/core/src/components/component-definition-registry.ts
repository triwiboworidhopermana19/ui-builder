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

export type BuiltInComponentKey = keyof typeof componentDefinitions
// eslint-disable-next-line @typescript-eslint/no-empty-object-type -- Feature packages declare their component keys here.
export interface InstalledComponentKeys {}

export type ComponentKey =
  keyof (typeof componentDefinitions & InstalledComponentKeys) | ExtensionComponentKey

export function isComponentKey(key: string): key is BuiltInComponentKey {
  return Object.hasOwn(componentDefinitions, key)
}
