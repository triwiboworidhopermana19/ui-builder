export type {} from '@ui-builder/commerce/navigation'
export type {} from '@ui-builder/commerce/components'
export type {} from '@ui-builder/commerce/container'
export type {} from '@ui-builder/dashboard/components'
export type {} from '@ui-builder/dashboard/container'

import * as v from 'valibot'
import {
  addNotice,
  renderTemplate,
  type ExportFiles,
  type ExportInput,
  type ExportModel,
  type ExportOutput,
} from '@ui-builder/codegen'
import type { LayoutNode } from '@ui-builder/core'
import { hasCheckout } from '@ui-builder/commerce/checkoutLayers'
import { skeletonLoadingScript } from './generated/skeleton-runtime.ts'
import { templates } from './generated/templates.ts'
import { readIconShapes } from './icons.ts'
import { escapeText, type ElementNode } from './markup.ts'
import { ExportRenderer, type WebExportLinks } from './render.ts'
import { isProductPage } from './storefront/product-pages.ts'
import type { RuntimeSources } from './runtime/runtime.ts'
import type { WebExtensions } from './extensions.ts'
import {
  chartResourceSchema,
  iconResourceSchema,
  runtimeResourceSchema,
  webExportResourcesSchema,
} from './resource-schemas.ts'

export {
  runtimeFeatures,
  browserFeatures,
  featureSource,
  type RuntimeFeature,
  type RuntimeSources,
} from './runtime/runtime.ts'

export { componentLabel, nameAllocator, pascalCase } from './names.ts'
export {
  usedExtensionRuntimes,
  type WebExtensionComponent,
  type WebExtensionRuntimes,
  type WebExtensions,
} from './extensions.ts'
export type { ExportRenderer } from './render.ts'
export {
  activePathSlot,
  analyzeComponents,
  componentOverrides,
  textNames,
  type BindingValue,
  type Instance,
  type Variant,
} from './component-structure.ts'
export {
  attributes,
  escapeText,
  hasInteractions,
  jsLiteral,
  voidTags,
  type Attribute,
  type ElementNode,
  type MarkupNode,
} from './markup.ts'

export { html } from './serialize-html.ts'

export interface WebExportResources {
  loadRuntime(): Promise<{ styles: string; interactions: string | RuntimeSources }>
  loadIcons?(): Promise<{ sprite: string; license: string } | undefined>
  loadCharts?(): Promise<{ script: string; license: string; notice: string }>
  extensions?: WebExtensions
}

export interface WebExportTarget extends WebExportLinks {
  publicPrefix: string
  pruneUnusedAssets?: boolean
}

function invalidResource(detail: string): never {
  throw new Error(`Invalid web export resource: ${detail}.`)
}

export function projectName(document: ExportModel) {
  return (
    document.home.title
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '') || 'ui-builder-site'
  )
}

function usesIcons(node: LayoutNode): boolean {
  return (
    node.type === 'storeIcon' ||
    node.type === 'storeSearch' ||
    node.type === 'deliveryLocation' ||
    (node.type === 'button' && Boolean(node.props.buttonIcon)) ||
    (node.type === 'container' && node.children.some(usesIcons))
  )
}

function validateLoadedResources(runtime: unknown, iconSource: unknown) {
  if (!v.safeParse(runtimeResourceSchema, runtime).success) {
    invalidResource('runtime resources are invalid')
  }

  if (iconSource !== undefined && !v.safeParse(iconResourceSchema, iconSource).success) {
    invalidResource('icon resources are invalid')
  }
}

export const skeletonLoading = {
  script: skeletonLoadingScript,
  styles: templates['skeleton-loading.css'],
  readme: templates['skeleton-loading-readme.md'],
}

export const customStyles = templates['custom.css']

export function webPageStyles(renderer: ExportRenderer, baseStyles: string) {
  const site = [
    baseStyles,
    ...renderer.extensionStyles.values(),
    ...(renderer.hasSkeletons ? [skeletonLoading.styles] : []),
  ].join('\n')

  return { site, layout: renderer.styles.toString() }
}

export async function prepareWebExport(
  input: ExportInput,
  target: WebExportTarget,
  resources: WebExportResources,
) {
  if (!v.safeParse(webExportResourcesSchema, resources).success) {
    invalidResource('invalid loader or extension definition')
  }

  const document = input.model

  const needsIcons = document.pages.some(
    (page) => isProductPage(page) || page.nodes.some(usesIcons),
  )

  const [runtime, iconSource] = await Promise.all([
    resources.loadRuntime(),
    needsIcons ? resources.loadIcons?.() : undefined,
  ])

  validateLoadedResources(runtime, iconSource)

  const icons: ReadonlyMap<string, ElementNode[]> = iconSource?.license
    ? readIconShapes(iconSource.sprite)
    : new Map()

  const iconLicense = icons.size ? iconSource?.license : undefined

  const renderer = new ExportRenderer(document, target, icons, resources.extensions)

  if (needsIcons && !iconLicense) {
    addNotice(renderer.notices, 'Project', 'Icons', 'The storefront icons could not be bundled.')
  }

  async function finish(files: ExportFiles): Promise<ExportOutput> {
    const resourcePrefix = target.publicPrefix

    files['licenses/admincn-free-MIT.txt'] = templates['admincn-free-MIT.txt']

    if (iconLicense && (!target.pruneUnusedAssets || renderer.hasLucideIcons)) {
      files['licenses/lucide-ISC.txt'] = iconLicense
    }

    for (const [path, value] of Object.entries(input.assets)) {
      if (!target.pruneUnusedAssets || renderer.usedAssets.has(path)) {
        files[resourcePrefix + path] = value
      }
    }

    if (renderer.hasCharts) {
      const charts = await resources.loadCharts?.()

      if (!charts) {
        throw new Error('Chart export resources are unavailable.')
      }

      if (!v.safeParse(chartResourceSchema, charts).success) {
        invalidResource('chart resources are invalid')
      }

      files[resourcePrefix + 'assets/echarts.js'] = charts.script
      files['licenses/echarts-LICENSE.txt'] = charts.license
      files['licenses/echarts-NOTICE.txt'] = charts.notice
    }

    if (document.pages.some(({ nodes }) => hasCheckout(nodes))) {
      addNotice(
        renderer.notices,
        'Project',
        'Checkout',
        'Checkout uses a browser-local demo order and receipt. Delivery details are used for form validation.',
      )
    }

    const allNotices = [...input.notices]

    for (const { page, layer, message } of renderer.notices) {
      addNotice(allNotices, page, layer, message)
    }

    const notices = allNotices.map(({ page, layer, message }) => {
      const [title, name, detail] = [page, layer, message].map(escapeText)

      return `- ${title} / ${name} — ${detail}`.replace(/\s+/g, ' ')
    })

    files['EXPORT-NOTES.md'] = renderTemplate(templates['export-notes.md'], {
      notices: notices.join('\n') || 'No export limitations detected for this project.',
    })

    return { files, notices: renderer.notices }
  }

  return {
    renderer,
    styles: runtime.styles,
    interactions: runtime.interactions,
    finish,
  }
}
