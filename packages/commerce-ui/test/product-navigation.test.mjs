import assert from 'node:assert/strict'
import { test } from 'node:test'
import { createStorefrontProductIndex } from '../src/storefront/storefront-product-navigation.ts'

function listingPage(id, productIds) {
  return {
    id,
    nodes: [
      {
        id: `${id}-catalog`,
        type: 'container',
        props: { layout: 'catalog' },
        children: productIds.map((productId, index) => ({
          id: `${id}-card-${index}`,
          type: 'container',
          props: { layout: 'product', catalogProductId: productId },
          children: [],
        })),
      },
    ],
  }
}

test('product routes prefer the active listing and otherwise retain page order', () => {
  const mug = { id: 'mug', slug: 'clay-mug' }
  const hidden = { id: 'hidden', slug: 'unlisted-product' }
  const home = listingPage('home', ['mug', 'mug'])
  const shop = listingPage('shop', ['mug'])
  const about = listingPage('about', [])
  const index = createStorefrontProductIndex([mug, hidden], [home, shop, about])

  assert.equal(index.productById(mug.id), mug)
  assert.equal(index.productBySlug(mug.slug), mug)
  assert.equal(index.pageForSlug(mug.slug, shop.id), shop)
  assert.equal(index.pageForSlug(mug.slug, about.id), home)
  assert.equal(index.pageForSlug(hidden.slug), undefined)
  assert.equal(index.pageForSlug('unknown'), undefined)
  assert.equal(index.cardForProduct(home.nodes[0].children, mug.id), home.nodes[0].children[0])
})
