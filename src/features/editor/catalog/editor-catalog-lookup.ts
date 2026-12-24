import { computed } from 'vue'
import {
  catalogFieldValues,
  catalogProductCardFor,
  resolveCatalogNodes,
} from '@ui-builder/commerce/catalogProducts'
import type { LayoutNode } from '@ui-builder/core/layout'
import type { EditorSession } from '../useEditorSession'

export function createEditorCatalogLookup({
  project,
  layout,
  mainEdit,
  selectedId,
}: EditorSession) {
  const productsById = computed(
    () => new Map(project.value.products.map((product) => [product.id, product])),
  )

  const productUsage = computed(() => {
    const counts = new Map<string, number>()
    const visited = new Set<LayoutNode>()

    function count(nodes: LayoutNode[]) {
      for (const node of nodes) {
        if (node.type !== 'container' || visited.has(node)) {
          continue
        }

        visited.add(node)
        const id = node.props.catalogProductId

        if (id) {
          counts.set(id, (counts.get(id) ?? 0) + 1)
        }

        count(node.children)
      }
    }

    count(project.value.sharedSections)
    project.value.reusableComponents.forEach(({ root }) => count([root]))
    project.value.pages.forEach((page) => count(page.nodes))

    return counts
  })

  const renderPages = computed(() =>
    project.value.pages.map((page) => ({
      ...page,
      nodes: resolveCatalogNodes(page.nodes, productsById.value),
    })),
  )

  const renderLayout = computed(() =>
    mainEdit.value
      ? { ...layout.value, nodes: resolveCatalogNodes(layout.value.nodes, productsById.value) }
      : renderPages.value.find((page) => page.id === layout.value.id)!,
  )

  const selectedProductCard = computed(() =>
    selectedId.value ? catalogProductCardFor(layout.value.nodes, selectedId.value) : undefined,
  )

  const selectedProduct = computed(() => {
    const id = selectedProductCard.value?.props.catalogProductId

    return id ? productsById.value.get(id) : undefined
  })

  const selectedProductFields = computed(() => {
    const card = selectedProductCard.value
    const product = selectedProduct.value

    return card && product && selectedId.value
      ? catalogFieldValues(card, product).get(selectedId.value)
      : undefined
  })

  return {
    productsById,
    productUsage,
    renderPages,
    renderLayout,
    selectedProductCard,
    selectedProduct,
    selectedProductFields,
  }
}
