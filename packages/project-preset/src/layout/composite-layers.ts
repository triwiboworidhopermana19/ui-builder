import {
  analyticsPanelLayer,
  dashboardHeaderLayer,
  dashboardSidebarLayer,
  dashboardSummaryLayer,
  metricCardLayer,
} from '@ui-builder/dashboard/dashboardLayers'
import {
  catalogControls,
  productCardLayer,
  shoppingContentLayer,
  storefrontHeaderLayer,
} from '@ui-builder/commerce/marketplaceLayers'
import { legacyStoreDashboard } from '@ui-builder/dashboard/storeDashboardTemplate'
import { testimonialCardLayer } from '@ui-builder/landing-pages/testimonials'
import type {
  BlockTemplateNode,
  ContainerNode,
  LayoutDocument,
  LayoutNode,
} from '@ui-builder/core/layout'
import type { BlockProps } from '@ui-builder/core/componentDefinitions'

type ValidateNodes = (nodes: unknown[], ids: Set<string>) => LayoutNode[] | undefined

const maxGeneratedLayerIdLength = 64

export function expandLayoutComposites(
  layout: LayoutDocument,
  ids: Set<string>,
  validateNodes: ValidateNodes,
): LayoutDocument {
  const hasStorefront = hasStorefrontBlock(layout.nodes)
  return {
    version: 1,
    nodes: layout.nodes.map((node) => expandComposites(node, ids, hasStorefront, validateNodes)),
  }
}

function hasStorefrontBlock(nodes: LayoutNode[]): boolean {
  return nodes.some(
    (node) =>
      node.type === 'storefront' ||
      (node.type === 'container' && hasStorefrontBlock(node.children)),
  )
}

function createCompositeFactory(node: LayoutNode, ids: ReadonlySet<string>) {
  let childIndex = 0
  const generatedIds = new Set<string>()

  return function instantiate(layer: BlockTemplateNode, root = false): unknown {
    let id = node.id
    if (!root) {
      do {
        const suffix = `-layer-${++childIndex}`
        id = node.id.slice(0, maxGeneratedLayerIdLength - suffix.length) + suffix
      } while (ids.has(id) || generatedIds.has(id))
      generatedIds.add(id)
    }
    const props = { ...layer.props }
    if (layer.type !== 'container') {
      if (node.type === 'dashboard') applyDashboardTemplateProps(layer, props, node.props)
      return { ...layer, id, props }
    }

    return {
      ...layer,
      id,
      ...(root ? { name: node.name ?? layer.name, style: node.style } : {}),
      props:
        root && node.type === 'dashboard'
          ? { ...props, dashboardRows: node.props.dataRows }
          : props,
      children: layer.children.map((child) => instantiate(child)),
    }
  }
}

function applyDashboardTemplateProps(
  layer: BlockTemplateNode,
  props: BlockProps,
  dashboardProps: BlockProps,
) {
  if (layer.type === 'heading' && layer.name === 'Workspace title') props.text = dashboardProps.text
  if (layer.type === 'text' && layer.name === 'Dashboard subtitle') {
    props.text = dashboardProps.description ?? props.text
  }
  if (layer.type === 'chart' && layer.props.dashboardChart === 'trend') {
    Object.assign(props, { chartKind: dashboardProps.chartKind })
  }
}

function expandComposites(
  node: LayoutNode,
  ids: Set<string>,
  hasStorefront: boolean,
  validateNodes: ValidateNodes,
  editorial = false,
): LayoutNode {
  if (node.reusableComponentId) return node
  if (node.type === 'container')
    return expandContainerComposites(node, ids, hasStorefront, validateNodes)

  const template = compositeTemplate(node, hasStorefront, editorial)
  if (!template) return node

  ids.delete(node.id)
  const instantiate = createCompositeFactory(node, ids)
  const expanded = validateNodes([instantiate(template, true)], ids)?.[0]
  return expanded ? { ...expanded, reusableComponentId: node.reusableComponentId } : node
}

function expandContainerComposites(
  node: ContainerNode,
  ids: Set<string>,
  hasStorefront: boolean,
  validateNodes: ValidateNodes,
): ContainerNode {
  const catalog = node.props.layout === 'catalog'
  const gallery = catalog && node.props.catalogEditorial === true
  const productBlocks = catalog ? node.children.filter((child) => child.type === 'product') : []
  const children = node.children.map((child) =>
    expandComposites(child, ids, hasStorefront, validateNodes, gallery),
  )
  if (!productBlocks.length) {
    const testimonialRow =
      node.props.layout === 'row' &&
      node.children.length > 0 &&
      node.children.every(
        (child) => child.type === 'quote' && child.props.quoteStyle === 'testimonial',
      )
    return {
      ...node,
      props: testimonialRow ? { ...node.props, matchRowHeights: true } : node.props,
      children,
    }
  }

  const categories = [
    ...new Set(productBlocks.map((child) => child.props.productCategory?.trim() ?? '')),
  ]
    .filter(Boolean)
    .sort((a, b) => a.localeCompare(b))
  const instantiate = createCompositeFactory(node, ids)
  const controls =
    validateNodes(
      catalogControls(node.props.text, categories, gallery).map((layer) => instantiate(layer)),
      ids,
    ) ?? []
  return { ...node, props: { ...node.props, text: '' }, children: [...controls, ...children] }
}

function compositeTemplate(
  node: LayoutNode,
  hasStorefront: boolean,
  editorial: boolean,
): BlockTemplateNode | undefined {
  if (node.type === 'quote' && node.props.quoteStyle === 'testimonial')
    return testimonialCardLayer(node.name ?? 'Testimonial', node.props)
  if (node.type === 'product')
    return productCardLayer(node.name ?? node.props.text, node.props, editorial)
  if (node.type === 'storefront')
    return storefrontHeaderLayer(node.props.text, node.props.description ?? '')

  return dashboardTemplate(node) ?? (hasStorefront ? shoppingContentLayer(node) : undefined)
}

function dashboardTemplate(node: LayoutNode): BlockTemplateNode | undefined {
  const { text, description, dataRows } = node.props
  switch (node.type) {
    case 'dashboard':
      return legacyStoreDashboard.root
    case 'dashboardSidebar':
      return dashboardSidebarLayer(text, dataRows?.split('\n'))
    case 'dashboardHeader':
      return dashboardHeaderLayer(text, description ?? '')
    case 'dashboardSummary':
      return dashboardSummaryLayer(text, description ?? '')
    case 'chart':
    case 'dataTable':
      return node.props.bareData
        ? undefined
        : analyticsPanelLayer(node.type, node.name ?? text, node.props)
    case 'metric':
      return metricCardLayer(node.name ?? description ?? 'KPI card', node.props)
  }
}
