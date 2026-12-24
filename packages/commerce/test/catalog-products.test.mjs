import assert from 'node:assert/strict'
import { test } from 'node:test'
import { newCatalogProduct, readCatalogProduct } from '@ui-builder/commerce/catalogProducts'

test('catalog product validation normalizes drafts and checks images', () => {
  const draft = {
    ...newCatalogProduct('mug-1'),
    name: ' Glazed Mug ',
    sku: ' MUG-1 ',
    slug: undefined,
    gallery: [{ source: ' /mug.webp ', alt: ' Mug side view ' }],
  }

  const product = readCatalogProduct(draft)

  assert.equal(product.name, 'Glazed Mug')
  assert.equal(product.slug, '')
  assert.equal(product.sku, 'MUG-1')

  assert.deepEqual(product.photo, { source: '', alt: '' })
  assert.deepEqual(product.gallery, [{ source: '/mug.webp', alt: 'Mug side view' }])

  const invalidDrafts = [
    { ...draft, id: 'mug/1' },
    { ...draft, name: ' ' },
    { ...draft, slug: 'Glazed-Mug' },
    { ...draft, description: 'a'.repeat(12_000) + ' ' },
    { ...draft, photo: { source: '//example.com/mug.webp', alt: '' } },
    { ...draft, gallery: [{ source: ' ', alt: '' }] },
    { ...draft, gallery: Array(9).fill(draft.gallery[0]) },
  ]

  for (const invalid of invalidDrafts) {
    assert.equal(readCatalogProduct(invalid), undefined)
  }
})
