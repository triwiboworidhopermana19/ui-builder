import { initialCatalogProductLimit, isProductCard } from '@ui-builder/commerce/marketplaceLayers'
import type { LayoutNode } from '@ui-builder/core/layout'
import { element, type Attribute, type ElementNode } from '../markup.ts'

type ContainerNode = Extract<LayoutNode, { type: 'container' }>
type ContainerAttributes = Record<string, Attribute | undefined>

export function renderCatalog(
  node: ContainerNode,
  attributes: ContainerAttributes,
  title: ElementNode | undefined,
  renderChild: (child: LayoutNode) => ElementNode,
  useHeaderSearch: boolean,
) {
  const { props, children } = node

  const catalogLayers = useHeaderSearch
    ? children.filter((child) => child.type !== 'storeSearch')
    : children

  const catalogItems = catalogLayers.map((layer) => {
    const item = renderChild(layer)

    if (!isProductCard(layer)) {
      item.attrs.class += ' grid-full'
    }

    return item
  })

  const initialProductLimit = initialCatalogProductLimit(props.catalogEditorial, children)

  return element(
    props.landmark,
    { ...attributes, 'data-catalog': node.id, tabindex: '-1', 'data-limit': initialProductLimit },
    element('div', { class: 'export-catalog-grid' }, title, ...catalogItems),
  )
}
