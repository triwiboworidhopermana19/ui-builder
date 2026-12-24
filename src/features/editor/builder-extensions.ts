import {
  createExtensionRegistry,
  type BuilderExtension,
  type ExtensionComponentKey,
  type ExtensionField,
} from '@ui-builder/core'
import type { ComponentField as BuiltInField } from '@ui-builder/project-preset/componentDefinitions'
import type { WebExtensionComponent } from '@ui-builder/export-web-shared'
import type { VueExtensionComponent } from '@ui-builder/vue-runtime/extensions'
import { hostExtensions } from './host-extensions'

type EditorExtensionComponent = VueExtensionComponent & {
  web?: WebExtensionComponent
}

export type EditorExtension = BuilderExtension<EditorExtensionComponent>
export type EditorField = BuiltInField | ExtensionField

// The host chooses which trusted packages to install in the editor and both web exports.
const extensions: readonly EditorExtension[] = hostExtensions

export const editorExtensions = createExtensionRegistry(extensions)

const editorComponents = extensions.flatMap(({ id, components }) =>
  Object.entries(components).map(([name, { component, web }]) => {
    const key: ExtensionComponentKey = `${id}/${name}`
    const definition = editorExtensions.get(key)!

    return [key, { ...definition, component, web }] as const
  }),
)

export const extensionComponents = Object.fromEntries(editorComponents)

export const extensionWebRenderers = Object.fromEntries(
  editorComponents.flatMap(([key, { web }]) => (web ? [[key, web] as const] : [])),
)
