import {
  featureSource,
  usedExtensionRuntimes,
  type MarkupNode,
  type RuntimeSources,
  type RuntimeFeature,
  type WebExtensionRuntimes,
} from '@ui-builder/export-web-shared'
import { renderTemplate, type ExportFiles } from '@ui-builder/codegen'
import { templates } from './generated/templates.ts'

export function classicRuntime(sources: RuntimeSources, features: RuntimeFeature[]) {
  const scripts = features.map((name) => {
    const source = featureSource(sources, name)

    return [
      name + '.js',
      `globalThis.UIBuilderExport.register(${JSON.stringify(name)}, ${source})\n`,
    ] as const
  })

  return {
    'core.js': `globalThis.UIBuilderExport = (${sources.core.trim()})()\n`,
    ...Object.fromEntries(scripts),
    'boot.js': templates['boot.js'],
  }
}

export function addExtensionScripts(
  files: ExportFiles,
  extensions: WebExtensionRuntimes,
  ...pages: MarkupNode[]
) {
  return usedExtensionRuntimes(extensions, pages).map(([key, runtime]) => {
    const path = `assets/runtime/ext-${key}.js`

    files[path] = renderTemplate(templates['extension-runtime.js.tpl'], {
      key: JSON.stringify(`[data-builder-extension="${key}"]`),
      mount: runtime.html,
    })

    return path
  })
}
