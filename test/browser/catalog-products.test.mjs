import { expect, test } from '../helpers/browser-coverage.mjs'
import { readFile } from 'node:fs/promises'
import { createProject } from '@ui-builder/project-preset'
import { importJson, importProject } from '../helpers/project-files.mjs'

function productCard(id, productId, title, image, category = 'Ceramics') {
  return {
    id,
    type: 'container',
    props: { text: '', layout: 'product', catalogProductId: productId },
    children: [
      {
        id: `${id}-image`,
        type: 'image',
        props: { text: title, imageSource: image, opensProductDetails: true },
      },
      { id: `${id}-title`, type: 'heading', props: { text: title } },
      { id: `${id}-buy`, type: 'productBuy', props: { text: 'Add to bag', sku: productId } },
      {
        id: `${id}-details`,
        type: 'container',
        props: { text: 'Product details', layout: 'productDetails' },
        children: [{ id: `${id}-description`, type: 'text', props: { text: 'Handmade.' } }],
      },
      { id: `${id}-category`, type: 'productCategory', props: { text: category } },
    ],
  }
}

test('catalog edits update linked cards and product details keep gallery selection', async ({
  page,
}) => {
  const project = createProject({
    version: 1,
    nodes: [
      {
        id: 'catalog',
        name: 'Product catalog',
        type: 'container',
        props: { text: '', layout: 'catalog' },
        children: [
          productCard('mug-card', 'mug', 'Moss Glaze Mug', '/library/marketplace/moss-mug.webp'),
        ],
      },
    ],
  })
  project.products.push({
    id: 'mug',
    name: 'Moss Glaze Mug',
    slug: 'moss-glaze-mug',
    sku: 'moss-mug',
    maker: 'Fieldwork Studio',
    category: 'Ceramics',
    description: 'A handmade mug.',
    price: '$32',
    badge: '',
    photo: {
      source: '/library/marketplace/moss-mug.webp',
      alt: 'Moss Glaze Mug',
    },
    gallery: [
      {
        source: '/library/marketplace/cutouts/moss-mug.webp',
        alt: 'Moss Mug alternate angle',
      },
    ],
  })

  await page.goto('/')
  await importProject(page, project, 'catalog-products.json')
  const dock = page.getByRole('group', { name: 'Workspace panels' })
  await dock.getByRole('button', { name: 'Layers', exact: true }).click()
  const layers = page.getByRole('region', { name: 'Layers', exact: true })
  await layers.locator('[data-layer-row="catalog"] > button[aria-pressed]').click()
  await page.getByRole('button', { name: 'Manage catalog' }).click()

  const picker = page.getByRole('dialog', { name: 'Product catalog' })
  await picker.getByRole('searchbox', { name: 'Search products' }).fill('Moss')
  await picker.getByRole('button', { name: 'Edit Moss Glaze Mug' }).click()
  const editor = page.getByRole('dialog', { name: 'Edit product' })
  await editor.getByRole('textbox', { name: 'Product name' }).fill('Moss Glaze Travel Mug')
  await editor.getByRole('button', { name: 'Save product' }).click()

  await page.getByRole('button', { name: 'Editor preview', exact: true }).click()
  const preview = page.frameLocator('iframe[title="Page preview"]')

  await expect(preview.getByText('Moss Glaze Travel Mug', { exact: true })).toBeVisible()

  await preview.getByRole('link', { name: 'View details for Moss Glaze Travel Mug' }).click()

  await expect(preview.getByRole('heading', { name: 'Moss Glaze Travel Mug' })).toBeVisible()

  const gallery = preview.getByRole('group', { name: 'Product images' })

  await expect(gallery.getByRole('button')).toHaveCount(2)

  await gallery.getByRole('button', { name: 'Show product image 2' }).click()

  await expect(gallery.getByRole('button', { name: 'Show product image 2' })).toHaveAttribute(
    'aria-pressed',
    'true',
  )
  await expect(preview.locator('.product-detail-photo img')).toHaveAttribute(
    'src',
    '/library/marketplace/cutouts/moss-mug.webp',
  )
  await expect(preview.locator('.product-detail-photo img')).toHaveAttribute(
    'alt',
    'Moss Mug alternate angle',
  )
})

test('product reviews show topics alphabetically and filter by selected topic', async ({
  page,
}) => {
  const project = await readFile(
    new URL('../../public/examples/dovetail-house.json', import.meta.url),
  )
  await page.goto('/')
  await importJson(page, project, 'dovetail-house.json')
  await page.getByRole('button', { name: 'Editor preview', exact: true }).click()
  const preview = page.frameLocator('iframe[title="Page preview"]')
  await preview.getByRole('link', { name: 'View details for Dune Woven Throw' }).first().click()

  const reviews = preview.getByRole('region', { name: 'Customer reviews' })
  const topic = reviews.getByRole('combobox', { name: 'Topic' })

  await expect(topic.locator('option')).toHaveText(['All topics', 'Finish', 'Texture'])

  await topic.selectOption('Finish')

  await expect(reviews.getByRole('status')).toHaveText('1 review')
  await expect(reviews.getByText('Avery P.', { exact: true })).toBeVisible()
  await expect(reviews.getByText('Jamie R.', { exact: true })).toBeHidden()
})
