import {
  catalogProductCardFor,
  readCatalogProduct,
  type CatalogProduct,
  type ProductCardNode,
} from '@ui-builder/commerce/catalogProducts'
import { findLayoutNode, reusableInstanceRoot, type LayoutNode } from '@ui-builder/core/layout'
import { createBlockNode } from '@ui-builder/project-preset/library'
import { findMarketplaceCatalog, productCardLayer } from '@ui-builder/commerce/marketplaceLayers'
import { availableProductSlug } from '@ui-builder/commerce/catalogIdentity'
import { attachCatalogProduct, unlinkCatalogProduct as unlinkCard } from './editor-catalog-links'
import type { createEditorCatalogLookup } from './editor-catalog-lookup'
import type { EditorSession } from '../useEditorSession'

type CatalogLookup = ReturnType<typeof createEditorCatalogLookup>

export function createEditorCatalogProductActions(
  { project, layout, mainEdit, selectedId, recordChange, canvasMessage }: EditorSession,
  { productsById, productUsage, selectedProductCard }: CatalogLookup,
) {
  function unlinkCatalogProduct(card: ProductCardNode) {
    unlinkCard(card, productsById.value)
  }

  function changeCatalogProductLink(id: string) {
    if (mainEdit.value) {
      return
    }

    const card = selectedProductCard.value

    if (!card || (card.props.catalogProductId ?? '') === id) {
      return
    }

    const instance = reusableInstanceRoot(layout.value.nodes, card.id)
    const product = productsById.value.get(id)

    if (!product && (id || instance)) {
      return
    }

    recordChange()
    if (instance && product) {
      card.props.catalogProductId = product.id
      card.reusableOverrides = [
        ...new Set([...(card.reusableOverrides ?? []), 'props.catalogProductId']),
      ]
    } else if (product) {
      attachCatalogProduct(card, product)
    } else {
      unlinkCatalogProduct(card)
    }

    canvasMessage.value = product ? `Linked to ${product.name}.` : 'Product card made independent.'
  }

  function saveCatalogProduct(draft: CatalogProduct, cardId?: string) {
    if (mainEdit.value) {
      return 'Finish editing the main component to edit the product catalog.'
    }

    const product = readCatalogProduct(draft)

    if (!product) {
      return 'Check the product name, URL slug, and image URLs.'
    }

    const existing = project.value.products.find((entry) => entry.id === product.id)

    const slugs = new Set(
      project.value.products.filter((entry) => entry.id !== product.id).map((entry) => entry.slug),
    )
    product.slug ||= existing?.slug || availableProductSlug(product.name, slugs)

    if (slugs.has(product.slug)) {
      return 'This product URL is already in use.'
    }
    if (
      product.sku &&
      project.value.products.some((entry) => entry.id !== product.id && entry.sku === product.sku)
    ) {
      return 'This SKU already belongs to a product in this catalog.'
    }

    const card = cardId ? catalogProductCardFor(layout.value.nodes, cardId) : undefined

    if (cardId && (!card || card.id !== cardId)) {
      return 'The product card is no longer on this page.'
    }
    if (card && reusableInstanceRoot(layout.value.nodes, card.id)) {
      return 'Detach this instance before linking a product.'
    }

    const index = project.value.products.findIndex((entry) => entry.id === product.id)

    if (
      index >= 0 &&
      JSON.stringify(project.value.products[index]) === JSON.stringify(product) &&
      !card
    ) {
      return
    }

    recordChange()

    if (index < 0) {
      project.value.products.push(product)
    } else {
      project.value.products.splice(index, 1, product)
    }
    if (card) {
      attachCatalogProduct(card, product)
    }

    canvasMessage.value = `${product.name} saved to Products.`
  }

  function insertCatalogProduct(id: string) {
    if (mainEdit.value) {
      return
    }

    const product = productsById.value.get(id)

    if (!product) {
      return
    }

    const nodes = layout.value.nodes

    const catalog =
      selectedCatalogAncestor(nodes, selectedId.value) ?? findMarketplaceCatalog(nodes)
    if (catalog && reusableInstanceRoot(nodes, catalog.id)) {
      canvasMessage.value = 'Detach this instance before adding a card to its catalog.'

      return
    }

    const card = createProductCard(product, catalog?.props.catalogEditorial ?? false)

    if (!card) {
      return
    }

    recordChange()
    attachCatalogProduct(card, product)
    const destination = catalog?.children ?? nodes
    destination.push(card)
    selectedId.value = card.id
    canvasMessage.value = `${product.name} added as a linked card.`

    return true
  }

  function removeCatalogProduct(id: string) {
    if (mainEdit.value) {
      return
    }
    if (productUsage.value.has(id)) {
      return
    }

    const index = project.value.products.findIndex((product) => product.id === id)

    if (index < 0) {
      return
    }

    recordChange()
    project.value.products.splice(index, 1)
    canvasMessage.value = 'Product removed from Products.'

    return true
  }

  return {
    saveCatalogProduct,
    insertCatalogProduct,
    removeCatalogProduct,
    changeCatalogProductLink,
    unlinkCatalogProduct,
  }
}

function selectedCatalogAncestor(nodes: LayoutNode[], selectedId: string | undefined) {
  let cursor = selectedId

  while (cursor) {
    const found = findLayoutNode(nodes, cursor)

    if (found?.node.type === 'container' && found.node.props.layout === 'catalog') {
      return found.node
    }

    cursor = found?.parentId
  }
}

function createProductCard(product: CatalogProduct, catalogEditorial: boolean) {
  const card = createBlockNode(
    productCardLayer(
      product.name,
      {
        text: product.name,
        sku: product.sku,
        maker: product.maker,
        productCategory: product.category,
        description: product.description,
        price: product.price,
        productLabel: product.badge,
        imageSource: product.photo.source,
        imageAlt: product.photo.alt,
      },
      catalogEditorial,
    ),
    () => crypto.randomUUID(),
  )

  return card?.type === 'container' ? card : undefined
}
