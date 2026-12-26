import {
  relativeFile,
  renderTemplate,
  type ExportAdapter,
  type ExportFiles,
  type ExportPage,
} from '@ui-builder/codegen'
import {
  browserFeatures,
  componentLabel,
  customStyles,
  escapeText,
  hasInteractions,
  prepareWebExport,
  webPageStyles,
  skeletonLoading,
  type RuntimeSources,
  type ElementNode,
  type ExportRenderer,
  projectName,
  type MarkupNode,
  type WebExportResources,
} from '@ui-builder/export-web-shared'
import { templates } from './generated/templates.ts'
import { htmlExportManifest, htmlProductFile } from './manifest.ts'
import { componentScriptPath, createHtmlTemplates } from './component-templates.ts'
import { productCatalogScript, productPageScript, renderProductPage } from './product-page.ts'
import { addExtensionScripts, classicRuntime } from './runtime.ts'
import { htmlTarget } from './target.ts'
import { isProductPage } from '@ui-builder/export-web-shared/storefront'

export { htmlExportManifest } from './manifest.ts'

function hasChart(node: MarkupNode): boolean {
  return (
    typeof node !== 'string' &&
    (Object.hasOwn(node.attrs, 'data-chart') || node.children.some(hasChart))
  )
}

function htmlShell(
  page: Pick<ExportPage, 'file' | 'title'>,
  markup: string,
  scripts: string[],
  hasLayoutStyles: boolean,
) {
  const path = (file: string) => relativeFile(page.file, file)
  const assets = [
    `<link rel="stylesheet" href="${path('assets/site.css')}">`,
    ...(hasLayoutStyles ? [`<link rel="stylesheet" href="${path('assets/layout.css')}">`] : []),
    `<link rel="stylesheet" href="${path('assets/custom.css')}">`,
    ...scripts.map((script) => `<script defer src="${path(script)}"></script>`),
  ]

  return renderTemplate(templates['page.html'], {
    title: escapeText(page.title),
    assets: assets.map((line) => '  ' + line).join('\n'),
    markup,
  })
}

function addPageRuntime(
  files: ExportFiles,
  interactions: string | RuntimeSources,
  ...markup: MarkupNode[]
) {
  if (typeof interactions === 'string') {
    if (!markup.some(hasInteractions)) {
      return []
    }

    files['assets/interactions.js'] = interactions

    return ['assets/interactions.js']
  }

  const features = browserFeatures(...markup)

  if (!features.length) {
    return []
  }

  const scripts: string[] = []

  for (const [name, source] of Object.entries(classicRuntime(interactions, features))) {
    const file = 'assets/runtime/' + name

    files[file] = source
    scripts.push(file)
  }

  return scripts
}

function renderPages(
  files: ExportFiles,
  pages: readonly (readonly [ExportPage, ElementNode])[],
  renderer: ExportRenderer,
  interactions: string | RuntimeSources,
  hasLayoutStyles: boolean,
) {
  const sharedMarkup = createHtmlTemplates(
    pages.map(([, page]) => page),
    (id) => componentLabel(renderer.document.components[id]),
  )

  const project = projectName(renderer.document)
  const chartScripts = (markup: MarkupNode[]) =>
    renderer.hasCharts && markup.some(hasChart) ? ['assets/echarts.js'] : []

  const productPages = []

  for (const [page, markup] of pages) {
    if (isProductPage(page)) {
      productPages.push([page, markup] as const)

      continue
    }

    const runtime = addPageRuntime(files, interactions, markup)

    if (runtime.length) {
      markup.attrs['data-static-export'] = ''
      markup.attrs['data-export-project'] = project
    }

    const { markup: body, usesTemplates } = sharedMarkup.renderPage(markup)
    const scripts = [
      ...chartScripts([markup]),
      ...(usesTemplates ? [componentScriptPath] : []),
      ...runtime,
      ...addExtensionScripts(files, renderer.extensionRuntimes, markup),
    ]

    files[page.file] = htmlShell(page, body, scripts, hasLayoutStyles)
  }

  if (productPages.length) {
    const product = renderProductPage(
      renderer,
      productPages,
      sharedMarkup.renderPage,
      project,
      files,
    )

    const markup = productPages.map(([, root]) => root)
    const scripts = [
      ...chartScripts(markup),
      productCatalogScript,
      productPageScript,
      ...(product.usesComponents ? [componentScriptPath] : []),
      ...addPageRuntime(files, interactions, ...markup),
      ...addExtensionScripts(files, renderer.extensionRuntimes, ...markup),
    ]

    files[htmlProductFile] = htmlShell(
      { file: htmlProductFile, title: 'Product details' },
      product.markup,
      scripts,
      hasLayoutStyles,
    )
  }

  const componentScript = sharedMarkup.renderScript()

  if (componentScript) {
    files[componentScriptPath] = componentScript
  }
}

export function createHtmlAdapter(resources: WebExportResources): ExportAdapter {
  return {
    ...htmlExportManifest,
    async generate(input) {
      const document = input.model
      const { renderer, styles, interactions, finish } = await prepareWebExport(
        input,
        htmlTarget,
        resources,
      )

      const pages = document.pages.map((page) => [page, renderer.render(page)] as const)
      const { site: siteStyles, layout: layoutStyles } = webPageStyles(renderer, styles)

      const files: ExportFiles = {
        'assets/site.css': siteStyles,
        'assets/custom.css': customStyles,
        'README.md': templates['README.md'],
        'serve.json': templates['serve.json'],
      }

      if (layoutStyles) {
        files['assets/layout.css'] = layoutStyles
      }

      renderPages(files, pages, renderer, interactions, Boolean(layoutStyles))

      if (renderer.hasSkeletons) {
        const module = 'assets/skeleton-loading.js'

        files[module] = skeletonLoading.script
        files['README.md'] =
          templates['README.md'].trimEnd() +
          '\n\n' +
          renderTemplate(skeletonLoading.readme, { module })
      }

      return finish(files)
    },
  }
}
