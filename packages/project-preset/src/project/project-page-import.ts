import { availableProductSlug } from '@ui-builder/commerce/catalogIdentity'
import { isExtensionComponentKey } from '@ui-builder/core'
import type { CatalogProduct } from '@ui-builder/commerce/catalogProducts'
import type { ReusableComponent } from '@ui-builder/core/reusableComponents'
import { copyNode, type LayoutNode } from '@ui-builder/core/layout'
import type { ButtonAction } from '@ui-builder/core/pageActions'
import type { BuilderProject, SharedSection } from './project-types.ts'
import { availableUrlSlug, urlSlug } from '@ui-builder/core/urlSlug'

function* layers(nodes: LayoutNode[]): Generator<LayoutNode> {
  for (const node of nodes) {
    yield node
    if (node.type === 'container') yield* layers(node.children)
  }
}

function layerIds(project: BuilderProject) {
  const roots = [
    ...project.pages.flatMap(({ nodes }) => nodes),
    ...project.sharedSections,
    ...project.reusableComponents.map(({ root }) => root),
  ]
  return Array.from(layers(roots), (node) => node.id)
}

function copyLayers(nodes: LayoutNode[], allocateId: () => string) {
  const ids = new Map<string, string>()
  const copies = nodes.map((node) =>
    copyNode(node, (id) => {
      const next = allocateId()
      ids.set(id, next)
      return next
    }),
  )
  return { ids, copies }
}

function copyCatalogProducts(
  source: CatalogProduct[],
  destination: CatalogProduct[],
  allocateId: () => string,
) {
  const slugs = new Set(destination.map(({ slug }) => slug))
  const skus = new Set(destination.map(({ sku }) => sku))
  const products = new Map<string, CatalogProduct>()
  const skuMap = new Map<string, string>()

  for (const product of source) {
    const slug = availableProductSlug(product.slug || product.name, slugs)
    const sku = availableSku(product.sku, skus)
    slugs.add(slug)
    if (product.sku) {
      skus.add(sku)
      skuMap.set(product.sku, sku)
    }
    products.set(product.id, {
      ...product,
      id: allocateId(),
      slug,
      sku,
      photo: { ...product.photo },
      gallery: product.gallery.map((photo) => ({ ...photo })),
    })
  }
  return { products, skuMap }
}

function availableSku(base: string, used: ReadonlySet<string>) {
  let sku = base
  for (let number = 2; sku && used.has(sku); number++) {
    const suffix = `-${number}`
    sku = `${base.slice(0, 128 - suffix.length)}${suffix}`
  }
  return sku
}

function copyAction(
  action: ButtonAction,
  sourcePageId: string,
  pageId: string,
  remapPage: (id: string) => string,
  remapLayer: (id: string) => string,
): ButtonAction {
  if (action.kind === 'page') {
    const { activeOn, filter, ...rest } = action
    return {
      ...rest,
      target: action.target ? remapPage(action.target) : '',
      ...(activeOn?.includes(sourcePageId) && { activeOn: [pageId] }),
      ...(filter && {
        filter: {
          ...filter,
          target: action.target === sourcePageId ? remapLayer(filter.target) : filter.target,
        },
      }),
    }
  }
  if ((action.kind === 'openBag' || action.kind === 'checkout') && action.target)
    return { ...action, target: remapPage(action.target) }
  return { ...action }
}

type CopiedComponent = { component: ReusableComponent; ids: Map<string, string> }

export function copyProjectPage(
  destination: BuilderProject,
  source: BuilderProject,
  sourcePageId: string,
  createId: () => string,
) {
  const page = source.pages.find(({ id }) => id === sourcePageId)
  if (!page) return

  const reservedIds = new Set(
    [destination, source].flatMap((project) => [
      ...layerIds(project),
      ...project.pages.map(({ id }) => id),
      ...project.products.map(({ id }) => id),
      ...project.reusableComponents.map(({ id }) => id),
    ]),
  )
  function allocateId() {
    let id = createId()
    while (reservedIds.has(id)) id = createId()
    reservedIds.add(id)
    return id
  }

  const pageId = allocateId()
  const importedPage = copyLayers(page.nodes, allocateId)
  const includedComponents = new Set(
    Array.from(layers(page.nodes), (node) => node.reusableComponentId),
  )
  const templates = source.reusableComponents.filter(({ id }) => includedComponents.has(id))
  const componentCopies = new Map<string, CopiedComponent>()
  for (const template of templates) {
    const { copies, ids } = copyLayers([template.root], allocateId)
    componentCopies.set(template.id, {
      component: { ...template, id: allocateId(), root: copies[0] },
      ids,
    })
  }

  const productIds = new Set(
    Array.from(layers([...page.nodes, ...templates.map(({ root }) => root)]), (node) =>
      node.type === 'container' ? node.props.catalogProductId : undefined,
    ),
  )
  const { products, skuMap } = copyCatalogProducts(
    source.products.filter(({ id }) => productIds.has(id)),
    destination.products,
    allocateId,
  )
  const groups = new Map<string, string>()
  const missingPages = new Map<string, string>()
  const sourceSlugs = new Map(source.pages.map(({ id, slug }) => [id, slug]))

  function remapPage(id: string) {
    if (id === sourcePageId) return pageId
    const existing = missingPages.get(id)
    if (existing) return existing
    const label = (sourceSlugs.get(id) ?? urlSlug(id)).slice(0, 60) || 'page'
    let missing = `unlinked-${label}-${allocateId()}`
    while (reservedIds.has(missing)) missing = `unlinked-${label}-${allocateId()}`
    reservedIds.add(missing)
    missingPages.set(id, missing)
    return missing
  }

  function updateBindings(node: LayoutNode, remapLayer: (id: string) => string) {
    const { action, searchTarget, sku } = node.props
    if (action) node.props.action = copyAction(action, sourcePageId, pageId, remapPage, remapLayer)
    if (searchTarget) node.props.searchTarget = remapLayer(searchTarget)
    if (sku && !isExtensionComponentKey(node.type)) node.props.sku = skuMap.get(sku) ?? sku
    if (node.type === 'container' && node.props.catalogProductId) {
      node.props.catalogProductId = products.get(node.props.catalogProductId)?.id
    }
    if (node.duplicateGroupId) {
      const group = node.duplicateGroupId
      const next = groups.get(group) ?? allocateId()
      groups.set(group, next)
      node.duplicateGroupId = next
    }
    if (node.reusableOverrides) node.reusableOverrides = [...node.reusableOverrides]
  }

  function rewrite(
    nodes: LayoutNode[],
    ids: ReadonlyMap<string, string>,
    inheritedComponent?: CopiedComponent,
  ) {
    const remapLayer = (id: string) => ids.get(id) ?? importedPage.ids.get(id) ?? id
    for (const node of nodes) {
      const component = node.reusableComponentId
        ? componentCopies.get(node.reusableComponentId)
        : inheritedComponent
      if (node.reusableComponentId && component) node.reusableComponentId = component.component.id
      if (node.reusableLayerId && component) {
        node.reusableLayerId = component.ids.get(node.reusableLayerId)
      }
      updateBindings(node, remapLayer)
      if (node.type === 'container') rewrite(node.children, ids, component)
    }
  }

  rewrite(importedPage.copies, importedPage.ids)
  for (const { component, ids } of componentCopies.values()) rewrite([component.root], ids)

  const shared = new Set<LayoutNode>(source.sharedSections)
  const sharedSections = importedPage.copies.filter(
    (node, index): node is SharedSection =>
      node.type === 'container' && shared.has(page.nodes[index]),
  )
  const slug = availableUrlSlug(
    page.slug,
    new Set(destination.pages.map((item) => item.slug)),
    'page',
  )
  const names = new Set(destination.pages.map(({ name }) => name))
  let name = page.name
  for (let number = 2; names.has(name); number++) {
    const suffix = ` (${number})`
    name = `${page.name.slice(0, 80 - suffix.length).trimEnd()}${suffix}`
  }
  const added = { ...page, id: pageId, slug, name, nodes: importedPage.copies }

  return {
    page: added,
    project: {
      ...destination,
      pages: [...destination.pages, added],
      sharedSections: [...destination.sharedSections, ...sharedSections],
      reusableComponents: [
        ...destination.reusableComponents,
        ...Array.from(componentCopies.values(), ({ component }) => component),
      ],
      products: [...destination.products, ...products.values()],
    },
  }
}
