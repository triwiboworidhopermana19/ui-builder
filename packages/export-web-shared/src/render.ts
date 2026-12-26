import { type ExportModel, type ExportNotice, type ExportPage } from '@ui-builder/codegen'
import { isExtensionComponentKey, type ExtensionComponentKey } from '@ui-builder/core'
import { normalizeImageSource } from '@ui-builder/core/componentDefinitions'
import type { readDashboardRows } from '@ui-builder/dashboard/dashboardData'
import type { DashboardPeriod } from '@ui-builder/dashboard/dashboardOptions'
import type { LayoutNode } from '@ui-builder/core/layout'
import { pageRowsWithFooter } from '@ui-builder/core/layerStyle'
import {
  findMarketplaceCatalog,
  hasStorefrontSearch,
  type readProductCard,
} from '@ui-builder/commerce/marketplaceLayers'
import {
  inlineStoreIconPath,
  resolveStoreIcon,
  storeIconAttributes,
} from '@ui-builder/commerce/storeIcons'
import { navigationIconPaths } from '@ui-builder/core/navigationIcons'
import { renderContainer } from './containers/container.ts'
import { renderBlock } from './blocks/content-block.ts'
import { element as el, ExportStyles, styleDeclarations, type ElementNode } from './markup.ts'
import { renderProductDetail } from './storefront/product-detail.ts'
import { isProductPage, productDetails, type ProductPage } from './storefront/product-pages.ts'
import type { WebExtensionRuntime, WebExtensions } from './extensions.ts'

export interface RenderContext {
  annotateLayer?: (element: ElementNode, node: LayoutNode) => void
  product?: ReturnType<typeof readProductCard>
  includeReviewActions?: boolean
  productLink?: { href: string; titleLayerId?: string }
  dashboardRows?: ReturnType<typeof readDashboardRows>
  dashboardInitialPeriod?: DashboardPeriod
  adminDashboard?: boolean
  catalogWithHeaderSearchId?: string
  inNavigation?: boolean
}

export interface WebExportLinks {
  pageHref(from: ExportPage, to: ExportPage): string
  assetHref(page: ExportPage, file: string): string
  localImageHref?(source: string): string | undefined
}

type ComponentOutput = 'reference' | 'inline'

export class ExportRenderer {
  readonly styles = new ExportStyles()
  readonly usedAssets = new Set<string>()
  readonly extensionRuntimes = new Map<ExtensionComponentKey, WebExtensionRuntime>()
  readonly extensionStyles = new Map<ExtensionComponentKey, string>()
  readonly productViews = new WeakMap<ExportPage, ReturnType<typeof renderProductDetail>>()
  readonly productPages: ReadonlyMap<string, ProductPage>
  hasCharts = false
  hasSkeletons = false
  hasLucideIcons = false
  readonly notices: ExportNotice[] = []

  constructor(
    readonly document: ExportModel,
    readonly links: WebExportLinks,
    readonly icons: ReadonlyMap<string, ElementNode[]>,
    readonly extensions: WebExtensions = {},
  ) {
    this.productPages = new Map(
      document.pages.filter(isProductPage).map((page) => [page.extension.data.key, page]),
    )
  }

  render(
    page: ExportPage,
    nodes = page.nodes,
    exportComponents = true,
    annotateLayer?: RenderContext['annotateLayer'],
  ) {
    const context: RenderContext = {
      annotateLayer,
      catalogWithHeaderSearchId: hasStorefrontSearch(page.nodes)
        ? findMarketplaceCatalog(page.nodes)?.id
        : undefined,
    }

    const product = productDetails(page)

    const pageNodes = product
      ? nodes.filter((node) => node.type === 'container' && node.props.landmark === 'footer')
      : nodes

    const componentOutput = exportComponents ? 'reference' : 'inline'
    const content = pageNodes.map((node) => this.renderLayer(page, node, context, componentOutput))
    if (product) {
      const detail = renderProductDetail(this, page, product)
      this.productViews.set(page, detail)
      content.unshift(detail.markup)
    }

    const hasFooter = content.at(-1)?.tag === 'footer'

    return el(
      'main',
      {
        class: hasFooter ? 'export-page has-page-footer' : 'export-page',
        style: hasFooter
          ? styleDeclarations({ gridTemplateRows: pageRowsWithFooter(content.length) })
          : undefined,
        id: 'main-content',
        tabindex: '-1',
        'data-export-page': page.slug,
      },
      ...content,
    )
  }

  link(from: ExportPage, to: ExportPage) {
    return this.links.pageHref(from, to)
  }

  asset(page: ExportPage, source?: string) {
    const safe = source && normalizeImageSource(source)

    if (!safe) {
      return
    }
    if (!safe.startsWith('/')) {
      return safe
    }

    const file = this.document.assets[safe]

    if (!file) {
      return this.links.localImageHref?.(safe)
    }

    this.usedAssets.add(file)

    return this.links.assetHref(page, file)
  }

  icon(name?: string) {
    if (!name) {
      return
    }

    const icon = resolveStoreIcon(name)
    const inlinePath = inlineStoreIconPath(icon)

    if (inlinePath) {
      return el('svg', storeIconAttributes(true), el('path', { d: inlinePath }))
    }

    const shapes = this.icons.get(icon)

    if (!shapes) {
      return
    }

    this.hasLucideIcons = true

    return el('svg', storeIconAttributes(false), ...shapes)
  }

  navigationIcon(name: keyof typeof navigationIconPaths) {
    return el('svg', storeIconAttributes(true), el('path', { d: navigationIconPaths[name] }))
  }

  renderInlineLayer(page: ExportPage, node: LayoutNode, context: RenderContext = {}) {
    return this.renderLayer(page, node, context, 'inline')
  }

  private renderLayer(
    page: ExportPage,
    node: LayoutNode,
    context: RenderContext,
    componentOutput: ComponentOutput,
  ): ElementNode {
    const { props } = node

    const classes = [
      'export-layer',
      this.styles.layer(node),
      props.align ? `align-${props.align}` : '',
      props.size ? `size-${props.size}` : '',
    ]
      .filter(Boolean)
      .join(' ')

    const markup =
      node.type === 'container'
        ? renderContainer(this, page, node, context, (child, childContext) =>
            this.renderLayer(page, child, childContext, componentOutput),
          )
        : this.renderLeaf(page, node, context)

    markup.attrs.class = [markup.attrs.class, classes].filter(Boolean).join(' ')
    markup.attrs['data-skeleton-part'] = node.type
    if (node.type === 'container' && node.props.skeleton) {
      this.hasSkeletons = true
      markup.attrs['data-skeleton'] = ''
    }
    if (node.reusableComponentId) {
      markup.attrs['data-instance'] = ''
    }
    if (componentOutput === 'reference') {
      markup.component = this.findComponentId(page, node)
    }

    context.annotateLayer?.(markup, node)

    return markup
  }

  private renderLeaf(page: ExportPage, node: LayoutNode, context: RenderContext) {
    if (!isExtensionComponentKey(node.type)) {
      return renderBlock(this, page, node, context)
    }

    const extension = this.extensions[node.type]

    if (!extension) {
      throw new Error(
        `Component ${node.type} needs an export renderer. Register its web extension to continue.`,
      )
    }

    const result = extension.render({
      props: node.props,
      element: el,
      asset: (source) => (typeof source === 'string' ? this.asset(page, source) : undefined),
    })

    if (extension.styles) {
      this.extensionStyles.set(node.type, extension.styles)
    }
    if (extension.runtime) {
      this.extensionRuntimes.set(node.type, extension.runtime)
      result.attrs['data-builder-extension'] = node.type
    }

    return result
  }

  private findComponentId(page: ExportPage, node: LayoutNode) {
    if (node.reusableComponentId !== undefined) {
      return node.reusableComponentId
    }
    if (page.sharedIds.includes(node.id)) {
      return `shared:${node.id}`
    }
    if (!node.duplicateGroupId) {
      return
    }

    const groupId = `duplicate:${node.duplicateGroupId}`

    if (Object.hasOwn(this.document.components, groupId)) {
      return groupId
    }
  }
}
