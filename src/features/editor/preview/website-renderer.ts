import { prepareExportModel } from '@ui-builder/codegen'
import {
  html,
  prepareWebExport,
  projectName,
  webPageStyles,
  type ElementNode,
  type WebExportTarget,
} from '@ui-builder/export-web-shared'
import type { BuilderProject } from '@ui-builder/project-preset'
import type { LayoutNode } from '@ui-builder/core/layout'
import { libraryImageUrl } from '../library/library-image-url'
import {
  browserExportOptions,
  browserWebResources,
  loadBrowserSiteStyles,
} from '../export/export-adapters'

const target: WebExportTarget = {
  pageHref: (_, page) => '#/' + page.slug,
  assetHref: (_, file) => './' + file,
  localImageHref: libraryImageUrl,
  publicPrefix: '',
}

function markCanvasLayer(element: ElementNode, node: LayoutNode) {
  element.attrs['data-website-layer'] = node.id
}

export async function renderWebsite(
  project: BuilderProject,
  themeStyles: string,
  canvasPageId?: string,
) {
  const input = await prepareExportModel(project, {
    ...browserExportOptions,
    loadImage: undefined,
  })

  const { renderer, styles } = await prepareWebExport(input, target, {
    ...browserWebResources,

    async loadRuntime() {
      const siteStyles = await loadBrowserSiteStyles()

      return { styles: siteStyles + themeStyles, interactions: '' }
    },
  })

  const canvasPage = input.model.pages.find(({ id }) => id === canvasPageId)
  const visiblePages = canvasPageId ? [canvasPage ?? input.model.home] : input.model.pages
  const annotate = canvasPageId ? markCanvasLayer : undefined

  const pages = visiblePages.map((page) => {
    const root = renderer.render(page, page.nodes, false, annotate)

    return { page, root, markup: html(root) }
  })

  const sheets = webPageStyles(renderer, styles)

  return {
    pages,
    styles: sheets.site + '\n' + sheets.layout,
    home: input.model.home.slug,
    storageKey: 'website-preview-' + projectName(input.model),
    runtimes: renderer.extensionRuntimes,
  }
}
