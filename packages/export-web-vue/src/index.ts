import { renderTemplate, type ExportAdapter, type ExportFiles } from '@ui-builder/codegen'
import {
  browserFeatures,
  customStyles,
  escapeText,
  hasInteractions,
  prepareWebExport,
  webPageStyles,
  skeletonLoading,
  projectName,
  type RuntimeSources,
  type RuntimeFeature,
  type WebExtensionRuntimes,
  type WebExportResources,
} from '@ui-builder/export-web-shared'
import { templates } from './generated/templates.ts'
import { vueExportManifest } from './manifest.ts'
import { renderApp, renderRoutes, renderVuePages } from './pages.ts'
import { addExtensionModules, moduleRuntime, skeletonSource } from './runtime.ts'
import { vueTarget } from './target.ts'

export { vueExportManifest } from './manifest.ts'

function addRuntimeFiles(
  files: ExportFiles,
  interactions: string | RuntimeSources,
  features: RuntimeFeature[],
  interactive: boolean,
  extensions: WebExtensionRuntimes,
) {
  if (!interactive && !extensions.size) {
    return
  }

  const mounts = []

  if (interactive) {
    mounts.push({ name: 'mountInteractions', file: './index' })

    if (typeof interactions === 'string') {
      files['src/vendor/interactions.js'] = interactions
      files['src/runtime/index.ts'] = templates['single-script-runtime.ts']
    } else {
      Object.assign(files, moduleRuntime(interactions, features))
    }
  }

  if (extensions.size) {
    mounts.push({ name: 'mountExtensions', file: './extensions' })
    addExtensionModules(files, extensions)
  }

  files['src/runtime/page.ts'] = renderTemplate(templates['page-interactions.ts.tpl'], {
    imports: mounts.map(({ name, file }) => `import { ${name} } from '${file}'`).join('\n'),
    mounts: mounts.map(({ name }) => `    disposers.push(${name}(page))`).join('\n'),
  })
}

export function createVueAdapter(resources: WebExportResources): ExportAdapter {
  return {
    ...vueExportManifest,
    async generate(input) {
      const document = input.model
      const { renderer, styles, interactions, finish } = await prepareWebExport(
        input,
        vueTarget,
        resources,
      )

      const project = projectName(document)
      const {
        definitions,
        pages,
        files: pageFiles,
        routeLayouts,
      } = renderVuePages(document, renderer)

      const features = browserFeatures(...pages)
      const interactive =
        typeof interactions === 'string' ? pages.some(hasInteractions) : features.length > 0
      const hasExtensionRuntime = renderer.extensionRuntimes.size > 0

      const { site: siteStyles, layout: layoutStyles } = webPageStyles(renderer, styles)

      const files: ExportFiles = {
        'package.json': renderTemplate(templates['package.json'], { projectName: project }),
        'vite.config.ts': templates['vite.config.ts'],
        'tsconfig.json': templates['tsconfig.json'],
        'index.html': renderTemplate(templates['index.html'], {
          title: escapeText(document.home.title),
          chartScript: renderer.hasCharts ? '  <script src="/assets/echarts.js"></script>\n' : '',
        }),
        'src/main.ts': renderTemplate(templates['main.ts.tpl'], {
          layoutImport: layoutStyles ? "import './styles/layout.css'\n" : '',
        }),
        'src/styles/site.css': siteStyles,
        'src/styles/custom.css': customStyles,
        'src/App.vue': renderApp(project, interactive || hasExtensionRuntime),
        'src/routes.ts': renderRoutes(definitions, document.home, routeLayouts),
        'README.md': templates['README.md'],
        ...pageFiles,
      }

      if (layoutStyles) {
        files['src/styles/layout.css'] = layoutStyles
      }

      addRuntimeFiles(files, interactions, features, interactive, renderer.extensionRuntimes)

      if (renderer.hasSkeletons) {
        const module = 'src/runtime/skeleton-loading.ts'

        files[module] = skeletonSource
        files['README.md'] =
          templates['README.md'].trimEnd() +
          '\n\n' +
          renderTemplate(skeletonLoading.readme, { module })
      }

      return finish(files)
    },
  }
}
