import type { ExportPage } from '@ui-builder/codegen'
import { exportProductKey } from '../storefront/product-pages.ts'
import { readDashboardRows } from '@ui-builder/dashboard/dashboardData'
import {
  dashboardGlassControls,
  dashboardGlassKeys,
  dashboardThemes,
  isGlassDashboardTheme,
} from '@ui-builder/dashboard/dashboardTheme'
import type { LayoutNode } from '@ui-builder/core/layout'
import {
  isProductCard,
  readProductCard,
  productCardParts,
} from '@ui-builder/commerce/marketplaceLayers'
import { element, styleDeclarations, type ElementNode } from '../markup.ts'
import { renderCarousel } from './container-carousel.ts'
import { renderCatalog } from './container-catalog.ts'
import type { ExportRenderer, RenderContext } from '../render.ts'

type ContainerNode = Extract<LayoutNode, { type: 'container' }>

export function renderContainer(
  renderer: ExportRenderer,
  page: ExportPage,
  node: ContainerNode,
  context: RenderContext,
  renderLayer: (node: LayoutNode, context: RenderContext) => ElementNode,
) {
  const { props, children } = node
  const kind = props.layout
  const childContext = containerChildContext(renderer, page, node, context)

  const attributes = containerAttributes(node)

  const renderChild = (child: LayoutNode) => renderLayer(child, childContext)
  const title = props.text ? element('h2', { class: 'container-title' }, props.text) : undefined

  if (kind === 'carousel') {
    const slides = children.map(renderChild)

    return renderCarousel(renderer, props, attributes, slides)
  }

  if (kind === 'sidebar') {
    const content = [title, ...children.map(renderChild)]

    if (context.adminDashboard) {
      const label = children.find((child) => child.type === 'heading')?.props.text

      return renderDashboardSidebar(
        renderer,
        attributes,
        content,
        node.id,
        label || props.text || 'Navigation',
      )
    }

    return renderSidebar(attributes, content)
  }

  if (kind === 'disclosure') {
    return renderDisclosure(props, attributes, children.map(renderChild), context.inNavigation)
  }

  if (props.mobileNavigation === 'drawer') {
    return renderMobileNavigation(renderer, node.id, attributes, title, children.map(renderChild))
  }

  if (kind === 'catalog') {
    return renderCatalog(
      node,
      attributes,
      title,
      renderChild,
      node.id === context.catalogWithHeaderSearchId,
    )
  }

  if (kind === 'product' && childContext.product) {
    const listingLayers = children.filter(
      (child) =>
        (child.type !== 'container' || child.props.layout !== 'productDetails') &&
        (child.type !== 'badge' || child.props.text.trim()),
    )

    return element(
      'article',
      {
        ...attributes,
        'data-product': '',
        'data-category': childContext.product.category,
        'data-search-text': childContext.product.searchText,
      },
      title,
      ...listingLayers.map(renderChild),
    )
  }

  return element(
    props.landmark,
    {
      ...attributes,
      id: kind === 'tablePanel' ? `panel-${node.id}` : undefined,
      'data-dashboard-report-view': props.dashboardReportView,
      hidden: Boolean(
        context.dashboardRows &&
        props.dashboardReportView &&
        props.dashboardReportView !== 'Overview',
      ),
      tabindex: props.dashboardReportView ? '-1' : attributes.tabindex,
      ...(kind === 'dashboard' && {
        'data-dashboard': JSON.stringify(childContext.dashboardRows),
        'data-dashboard-id': node.id,
        'data-dashboard-navigation': props.dashboardNavigation,
        'data-dashboard-theme': props.dashboardTheme,
      }),
      'data-table-panel': kind === 'tablePanel' ? node.id : undefined,
    },
    title,
    ...children.map(renderChild),
  )
}

function renderMobileNavigation(
  renderer: ExportRenderer,
  id: string,
  attributes: ReturnType<typeof containerAttributes>,
  title: ElementNode | undefined,
  children: ElementNode[],
) {
  const dialogId = `mobile-menu-${id}`

  return element(
    'nav',
    { ...attributes, 'data-mobile-navigation': '' },
    title,
    element(
      'button',
      {
        type: 'button',
        class: 'mobile-navigation-toggle',
        'aria-label': 'Open menu',
        'aria-haspopup': 'dialog',
        'aria-expanded': 'false',
        'aria-controls': dialogId,
      },
      renderer.navigationIcon('menu'),
    ),
    element(
      'dialog',
      { id: dialogId, 'data-mobile-navigation-drawer': '', 'aria-label': 'Menu' },
      element(
        'div',
        { class: 'mobile-navigation-sheet' },
        element(
          'div',
          { class: 'mobile-navigation-heading' },
          element('h2', {}, 'Menu'),
          element(
            'button',
            {
              type: 'button',
              class: 'mobile-navigation-close',
              'aria-label': 'Close menu',
              autofocus: true,
            },
            renderer.navigationIcon('close'),
          ),
        ),
      ),
    ),
    element('div', { 'data-mobile-navigation-links': '' }, ...children),
  )
}

function renderDisclosure(
  props: ContainerNode['props'],
  attributes: ReturnType<typeof containerAttributes>,
  children: ElementNode[],
  inNavigation?: boolean,
) {
  const disclosure = element(
    'details',
    {
      ...attributes,
      open: props.initiallyOpen || undefined,
      'data-navigation-disclosure': inNavigation ? '' : undefined,
    },
    element(
      'summary',
      { 'data-skeleton-part': props.skeleton ? 'heading' : undefined },
      props.text || 'Details',
    ),
    ...children,
  )
  // A closed details element hides its non-summary children, including any overlay.
  return props.skeleton ? element('div', {}, disclosure) : disclosure
}

function containerChildContext(
  renderer: ExportRenderer,
  page: ExportPage,
  node: ContainerNode,
  inherited: RenderContext,
): RenderContext {
  const context = node.props.landmark === 'nav' ? { ...inherited, inNavigation: true } : inherited
  if (node.props.layout === 'dashboard') {
    return {
      ...context,
      dashboardRows: readDashboardRows(node.props.dashboardRows ?? ''),
      dashboardInitialPeriod: node.props.dashboardInitialPeriod,
      adminDashboard: node.props.dashboardTheme === 'admin',
    }
  }

  if (node.props.layout !== 'product') {
    return context
  }

  const product = readProductCard(node.children, node.name)
  const detail = renderer.productPages.get(exportProductKey(page, node))

  if (!detail) {
    return { ...context, product }
  }

  const title = productCardParts(node.children).listing.find((part) => part.type === 'heading')

  return {
    ...context,
    product,
    productLink: { href: renderer.link(page, detail), titleLayerId: title?.id },
  }
}

function renderSidebar(
  attributes: ReturnType<typeof containerAttributes>,
  children: Array<ElementNode | undefined>,
) {
  return element(
    'aside',
    { ...attributes, 'data-sidebar': '' },
    element(
      'button',
      {
        type: 'button',
        class: 'drawer-toggle action',
        'data-drawer-toggle': '',
        'aria-expanded': 'false',
      },
      '☰ Menu',
    ),
    element('div', { class: 'drawer-panel', 'data-drawer-panel': '' }, ...children),
  )
}

function renderDashboardSidebar(
  renderer: ExportRenderer,
  attributes: ReturnType<typeof containerAttributes>,
  children: Array<ElementNode | undefined>,
  id: string,
  label: string,
) {
  const navigationId = `dashboard-navigation-${id}`

  return element(
    'aside',
    { ...attributes, 'data-sidebar': '', 'data-admin-sidebar': '' },
    element(
      'div',
      { class: 'export-dashboard-rail' },
      element(
        'div',
        { class: 'export-dashboard-mobile-header' },
        element(
          'button',
          {
            type: 'button',
            class: 'drawer-toggle export-dashboard-icon-button',
            'data-drawer-toggle': '',
            'aria-label': 'Open dashboard navigation',
            'aria-controls': navigationId,
            'aria-haspopup': 'dialog',
            'aria-expanded': 'false',
          },
          renderer.navigationIcon('menu'),
        ),
        element('strong', {}, label),
      ),
      element(
        'button',
        {
          type: 'button',
          class: 'admin-sidebar-toggle export-dashboard-icon-button',
          'data-admin-sidebar-toggle': '',
          'aria-controls': navigationId,
          'aria-label': 'Collapse sidebar',
          'aria-expanded': 'true',
        },
        renderer.navigationIcon('dashboardSidebar'),
      ),
      element(
        'dialog',
        {
          class: 'drawer-panel',
          id: navigationId,
          'data-drawer-panel': '',
          'aria-label': 'Dashboard navigation',
          open: true,
        },
        element(
          'button',
          {
            type: 'button',
            class: 'export-dashboard-icon-button',
            'data-close-admin-drawer': '',
            'aria-label': 'Close dashboard navigation',
            autofocus: true,
          },
          renderer.navigationIcon('close'),
        ),
        element(
          'nav',
          { class: 'export-dashboard-sidebar-links', 'aria-label': 'Dashboard views' },
          ...children,
        ),
      ),
    ),
  )
}

function containerStyle(props: ContainerNode['props']) {
  const vars: Record<string, unknown> = {
    '--gap': props.gap + 'px',
    '--pad': props.padding + 'px',
    '--catalog-columns': props.catalogColumns,
    backgroundColor: props.background,
  }

  if (props.layout === 'dashboard') {
    const theme = dashboardThemes[props.dashboardTheme ?? 'dark']
    Object.assign(vars, {
      '--dash-bg': props.dashboardBackground ?? theme.background,
      '--dash-surface': props.dashboardSurface ?? theme.surface,
      '--dash-text': props.dashboardText ?? theme.text,
      '--dash-accent': props.dashboardAccent ?? theme.accent,
    })

    for (const key of dashboardGlassKeys) {
      const control = dashboardGlassControls[key]
      vars[control.cssProperty] = (props[key] ?? control.defaultValue) + control.unit
    }
  }

  return styleDeclarations(vars)
}

function containerClasses({ props, children }: ContainerNode) {
  const kind = props.layout

  return [
    'container',
    `layout-${kind}`,
    `surface-${props.containerSurface}`,
    props.stackOnMobile ? 'stack-mobile' : '',
    props.matchRowHeights ? 'match-heights' : '',
    props.darkFooter ? 'dark-footer' : '',
    props.inlineOverflow ? `overflow-${props.inlineOverflow}` : '',
    props.catalogEditorial ? 'editorial' : '',
    props.catalogDense ? 'dense' : '',
    kind === 'catalog' && props.catalogColumns ? 'catalog-custom-columns' : '',
    kind === 'catalog' && children.filter(isProductCard).length === 3 ? 'catalog-three' : '',
    kind === 'product' && props.productPresentation === 'gallery' ? 'export-product-gallery' : '',
    kind === 'dashboard' && isGlassDashboardTheme(props.dashboardTheme)
      ? `glass theme-${props.dashboardTheme}`
      : '',
  ]
    .filter(Boolean)
    .join(' ')
}

function containerAttributes(node: ContainerNode) {
  const { props } = node
  const style = containerStyle(props)

  return {
    class: containerClasses(node),
    style,
    'data-anchor': props.sectionAnchor || undefined,
    'aria-label':
      props.layout === 'storeHeaderRow' && props.landmark === 'nav'
        ? 'Catalog navigation'
        : undefined,
    tabindex: props.sectionAnchor ? '-1' : undefined,
  }
}
