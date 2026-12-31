import { codeDefinition, codeWebRenderers } from '@ui-builder/code-ui/definition'
import { prepareExportModel } from '@ui-builder/codegen'
import { resolveCatalogNodes } from '@ui-builder/commerce/catalogProducts'
import { createExtensionRegistry } from '@ui-builder/core'
import {
  html,
  prepareWebExport,
  webPageStyles,
  type MarkupNode,
} from '@ui-builder/export-web-shared'
import siteStyles from '@ui-builder/export-web-shared/assets/site.css?raw'
import storefrontStyles from '@ui-builder/export-web-shared/assets/storefront-listing.css?raw'
import { parseProjectJson, serializeProject } from '@ui-builder/project-preset'
import { inventoryExtension } from '../examples/inventory-ui'

const extensions = createExtensionRegistry([codeDefinition, inventoryExtension])
const inventoryNotice = inventoryExtension.components['stock-notice']

function keepLocalLinks(node: MarkupNode) {
  if (typeof node === 'string') {
    return
  }

  if (node.tag === 'a' && typeof node.attrs.href === 'string' && !node.attrs.href.startsWith('#')) {
    delete node.attrs.href
  }

  node.children.forEach(keepLocalLinks)
}

export function readExampleProject(json: string) {
  const project = parseProjectJson(json, extensions)

  if (!project) {
    throw new Error('Use a valid Builder project or layout. Check the component keys and fields.')
  }

  return project
}

export async function renderExample(json: string) {
  const project = readExampleProject(json)
  const input = await prepareExportModel(project, {
    extensions,
    prepareProject(project, extensions) {
      const restored = parseProjectJson(serializeProject(project), extensions)

      if (!restored) {
        return
      }

      const catalog = new Map(restored.products.map((product) => [product.id, product]))

      return {
        project: restored,
        resolveNodes: (nodes) => resolveCatalogNodes(nodes, catalog),
      }
    },
  })

  const { renderer, styles } = await prepareWebExport(
    input,
    {
      publicPrefix: '',
      pageHref: (_, page) => '#' + page.slug,
      assetHref: () => '',
    },
    {
      extensions: { ...codeWebRenderers, 'inventory/stock-notice': inventoryNotice.web },
      loadRuntime() {
        return Promise.resolve({ styles: siteStyles + storefrontStyles, interactions: '' })
      },
    },
  )

  const pages = input.model.pages.map((page) => {
    const markup = renderer.render(page)
    keepLocalLinks(markup)

    return { id: page.id, slug: page.slug, title: page.title, markup: html(markup) }
  })

  const sheets = webPageStyles(renderer, styles)

  return { pages, home: input.model.home.id, styles: sheets.site + '\n' + sheets.layout }
}

export function exampleDocument(markup: string, styles: string) {
  return `<!doctype html><html lang="en"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; form-action 'none'">
<style>${styles}
.export-page { min-height: 0; }
</style></head><body>${markup}</body></html>`
}
