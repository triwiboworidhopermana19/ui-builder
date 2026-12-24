import type { LayoutNode } from '@ui-builder/core/layout'
import type { BuilderPage, BuilderProject, ProjectNavigationDiagnostic } from './project-types.ts'

export function diagnoseProjectNavigation(project: BuilderProject): ProjectNavigationDiagnostic[] {
  const diagnostics: ProjectNavigationDiagnostic[] = []
  const pageNodes = new Map(project.pages.map((page) => [page.id, flattenNodes(page.nodes)]))
  const pageFilters = new Map(
    project.pages.map((page) => {
      const filters = new Map<string, Set<string>>()
      for (const node of pageNodes.get(page.id) ?? []) {
        if (node.type !== 'container') continue
        const keys =
          node.props.layout === 'catalog'
            ? ['category', 'search']
            : node.props.layout === 'tablePanel'
              ? ['search']
              : node.props.layout === 'dashboard'
                ? ['period']
                : []
        if (keys.length) filters.set(node.id, new Set(keys))
      }
      return [page.id, filters] as const
    }),
  )
  function add(
    code: ProjectNavigationDiagnostic['code'],
    page: BuilderPage,
    node: LayoutNode,
    target: string,
    message: string,
  ) {
    diagnostics.push({
      code,
      pageId: page.id,
      pageName: page.name,
      layerId: node.id,
      layerName: node.name || node.props.text || node.id,
      target,
      message,
    })
  }

  function diagnosePageAction(page: BuilderPage, node: LayoutNode) {
    const action = node.props.action
    if (action?.kind !== 'page' || !action.target) return

    const { target, filter } = action
    if (!pageNodes.has(target))
      add('page-target', page, node, target, 'This button has no valid destination page.')
    if (filter?.target && !pageFilters.get(target)?.get(filter.target)?.has(filter.key))
      add(
        'filter-target',
        page,
        node,
        `${target}:${filter.target}`,
        'Arrival filter does not match a filter on its destination page.',
      )
  }

  function diagnoseLocalTargets(
    page: BuilderPage,
    node: LayoutNode,
    anchors: ReadonlySet<string>,
    searchIds: ReadonlySet<string>,
  ) {
    const { action, sectionTarget, searchTarget } = node.props
    if (action?.kind === 'section' && action.target && !anchors.has(action.target))
      add(
        'section-target',
        page,
        node,
        action.target,
        'Links to a section anchor that does not exist.',
      )
    if (node.type === 'sectionLink' && sectionTarget && !anchors.has(sectionTarget))
      add(
        'section-target',
        page,
        node,
        sectionTarget,
        'Links to a section anchor that does not exist.',
      )
    if (
      (node.type === 'storeSearch' || node.type === 'tableSearch') &&
      searchTarget &&
      !searchIds.has(searchTarget)
    )
      add(
        'search-target',
        page,
        node,
        searchTarget,
        'Search is connected to a layer that does not exist on this page.',
      )
  }

  function diagnoseCommerceAction(page: BuilderPage, node: LayoutNode) {
    const action = node.props.action
    if (action?.kind !== 'openBag' && action?.kind !== 'checkout') return
    if (!action.target) return

    const { target } = action
    const openBag = action.kind === 'openBag'
    const requiredBlock = openBag ? 'cartItems' : 'checkoutForm'
    if (pageNodes.get(target)?.some((item) => item.type === requiredBlock)) return

    if (openBag)
      add('bag-target', page, node, target, 'Shopping bag target does not contain bag items.')
    else
      add(
        'checkout-target',
        page,
        node,
        target,
        'Checkout target does not contain a checkout form.',
      )
  }

  for (const page of project.pages) {
    const nodes = pageNodes.get(page.id) ?? []
    const anchors = new Set(
      nodes.flatMap((node) =>
        node.type === 'container' && node.props.sectionAnchor ? [node.props.sectionAnchor] : [],
      ),
    )
    const searchIds = new Set(
      nodes
        .filter(
          (node) =>
            node.type === 'container' &&
            (node.props.layout === 'catalog' || node.props.layout === 'tablePanel'),
        )
        .map(({ id }) => id),
    )
    for (const node of nodes) {
      diagnosePageAction(page, node)
      diagnoseLocalTargets(page, node, anchors, searchIds)
      diagnoseCommerceAction(page, node)
    }
  }
  return diagnostics
}

function flattenNodes(nodes: LayoutNode[]): LayoutNode[] {
  const result: LayoutNode[] = []
  const pending = [...nodes].reverse()
  while (pending.length) {
    const node = pending.pop()!
    result.push(node)
    if (node.type === 'container') pending.push(...node.children.slice().reverse())
  }
  return result
}
