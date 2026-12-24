import { renderTemplate, type ExportFiles } from '@ui-builder/codegen'
import {
  featureSource,
  type RuntimeSources,
  type RuntimeFeature,
  type WebExtensionRuntimes,
  pascalCase,
} from '@ui-builder/export-web-shared'
import {
  classicRuntimeAssets,
  runtimeSupportAssets,
  typeScriptRuntimeAssets,
} from '@ui-builder/export-web-shared/vue-runtime'
import { templates } from './generated/templates.ts'

export const skeletonSource = typeScriptRuntimeAssets['skeleton-loading.ts']

function runtimeIndex(features: RuntimeFeature[]) {
  return renderTemplate(templates['runtime-index.ts.tpl'], {
    imports: features
      .map((name) => `import mount${pascalCase(name)} from './${name}.ts'`)
      .join('\n'),
    registrations: features
      .map((name) => `mount.register(${JSON.stringify(name)}, mount${pascalCase(name)})`)
      .join('\n'),
  })
}

function builtInRuntime(features: RuntimeFeature[]) {
  const reporting = features.includes('reporting')
  const areas = [
    'browser',
    ...features.filter((name) => name === 'catalog' || name === 'reporting'),
  ] as const

  const modules = [
    'core.ts',
    'types.ts',
    'skeleton-loading.ts',
    ...Object.keys(typeScriptRuntimeAssets).filter(
      (path) => path.startsWith('private/') || (reporting && path.startsWith('reporting/')),
    ),
    ...features.map((name) => name + '.ts'),
  ]

  const files: ExportFiles = Object.fromEntries(
    modules.map((path) => ['src/runtime/' + path, typeScriptRuntimeAssets[path]]),
  )

  for (const area of areas) {
    files[`src/vendor/${area}-support.js`] = runtimeSupportAssets[area]
    files[`src/vendor/${area}-support.d.ts`] = templates[`vendor-${area}-support.d.ts`]
  }

  files['src/runtime/support.ts'] =
    areas.map((area) => `export * from '../vendor/${area}-support.js'`).join('\n') + '\n'
  files['src/runtime/index.ts'] = runtimeIndex(features)

  return files
}

function customRuntime(core: string, entries: readonly (readonly [RuntimeFeature, string])[]) {
  const files: ExportFiles = { 'src/runtime/index.ts': runtimeIndex(entries.map(([name]) => name)) }

  for (const [name, source] of [['core', core], ...entries]) {
    files[`src/vendor/${name}.js`] = 'export default ' + source + '\n'
    files[`src/vendor/${name}.d.ts`] =
      templates[name === 'core' ? 'custom-core.d.ts' : 'custom-feature.d.ts']
    files[`src/runtime/${name}.ts`] = `export { default } from '../vendor/${name}.js'\n`
  }

  return files
}

export function moduleRuntime(sources: RuntimeSources, features: RuntimeFeature[]): ExportFiles {
  const core = sources.core.trim()
  const entries = features.map((name) => [name, featureSource(sources, name)] as const)

  if (
    core === classicRuntimeAssets.core.trim() &&
    entries.every(([name, source]) => source === classicRuntimeAssets[name].trim())
  ) {
    return builtInRuntime(features)
  }

  return customRuntime(core, entries)
}

export function addExtensionModules(files: ExportFiles, extensions: WebExtensionRuntimes) {
  const imports: string[] = []
  const entries: string[] = []

  for (const [key, runtime] of extensions) {
    const name = `mount${imports.length}`

    imports.push(`import ${name} from './extensions/${key}'`)
    entries.push(`  [${JSON.stringify(key)}, ${name}],`)
    files[`src/runtime/extensions/${key}.ts`] = runtime.vue
  }

  files['src/runtime/extensions.ts'] = renderTemplate(templates['extension-runtime.ts.tpl'], {
    imports: imports.join('\n'),
    entries: entries.join('\n'),
  })
}
