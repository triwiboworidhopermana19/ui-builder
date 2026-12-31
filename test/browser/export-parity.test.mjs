import { readFile } from 'node:fs/promises'
import { expect, test } from '../helpers/browser-coverage.mjs'
import { createBlock } from '@ui-builder/project-preset/library'
import { createProject, parseProjectJson } from '@ui-builder/project-preset'
import {
  downloadProjectJson,
  downloadWebExport,
  importJson,
  importProject,
} from '../helpers/project-files.mjs'
import { buildVueAssets, openExport } from '../helpers/web-export.mjs'

const products = [
  ['Clay Cup', 'Ceramics'],
  ['Linen Tote', 'Textiles'],
  ['Clay Bowl', 'Ceramics'],
  ['Wool Throw', 'Textiles'],
  ['Clay Plate', 'Ceramics'],
  ['Canvas Tote', 'Textiles'],
]

function layer(id, type, text, settings = {}) {
  return { id, type, props: { text, ...settings } }
}

test('an authored Code panel preserves highlighting and source text in HTML and Vue', async ({
  page,
  context,
  baseURL,
}, testInfo) => {
  await page.goto('/')
  const library = page.getByRole('region', { name: 'Library', exact: true })

  await library.getByRole('button', { name: 'Elements', exact: true }).click()
  await library.getByRole('searchbox', { name: 'Search library' }).fill('Code panel')
  await library.getByRole('button', { name: 'Add Code panel' }).click()

  const properties = page.getByRole('region', { name: 'Properties', exact: true })
  const source = '<template>\n  <p>{{ message }}</p>\n</template>\n'
  await properties.getByRole('textbox', { name: 'Code', exact: true }).fill(source)
  const language = properties.getByRole('combobox', { name: 'Language' })
  await expect(language).toBeVisible()
  await language.selectOption('markup')
  await properties.getByText('Component options', { exact: true }).click()
  await properties.getByRole('checkbox', { name: 'Wrap long lines' }).check()

  const canvas = page.frameLocator('iframe[title="Page canvas"]')
  const panel = '.ui-code-panel[data-wrap="true"] pre > code'
  await expect(canvas.locator(panel)).toBeVisible()
  expect(await canvas.locator(panel).textContent()).toBe(source)
  await expect(canvas.locator(`${panel} .token.tag`).first()).toBeVisible()
  await expect(canvas.locator(`${panel} [data-code-line]`)).toHaveCount(4)

  const html = await downloadWebExport(page, /HTML website/)
  const vue = await downloadWebExport(page, /Vue source/)
  const vueSite = await buildVueAssets(vue, testInfo.outputPath('vue-code-panel'))

  for (const files of [html, vueSite]) {
    const output = await context.newPage()
    await openExport(output, baseURL, files)
    await expect(output.locator(panel)).toBeVisible()
    expect(await output.locator(panel).textContent()).toBe(source)
    await expect(output.locator(`${panel} .token.tag`).first()).toBeVisible()
    await expect(output.locator(`${panel} [data-code-line]`)).toHaveCount(4)
    await expect(output.locator('.ui-code-language')).toHaveText('HTML / Vue')
    await output.close()
  }
})

function catalogProject() {
  const cards = products.map(([title, category], index) => ({
    ...layer(`card-${index}`, 'container', '', { layout: 'product' }),
    children: [
      layer(`title-${index}`, 'heading', title),
      layer(`category-${index}`, 'productCategory', category),
    ],
  }))

  return createProject({
    version: 1,
    nodes: [
      {
        ...layer('carousel', 'container', 'Featured collections', {
          layout: 'carousel',
          carouselColumns: 1,
        }),
        children: [
          layer('slide-clay', 'text', 'Ceramics collection'),
          layer('slide-linen', 'text', 'Textiles collection'),
          layer('slide-new', 'text', 'New arrivals'),
        ],
      },
      layer('search', 'storeSearch', 'Search products', {
        searchTarget: 'catalog',
        searchDelay: 0,
      }),
      layer('jump-to-catalog', 'button', 'Jump to catalog', {
        action: { kind: 'section', target: 'browse-section' },
      }),
      layer('full-catalog', 'button', 'Open full catalog', {
        action: {
          kind: 'page',
          target: 'home',
          filter: { target: 'catalog', key: 'category', value: '' },
        },
      }),
      {
        ...layer('catalog', 'container', '', {
          layout: 'catalog',
          catalogEditorial: true,
          sectionAnchor: 'browse-section',
        }),
        children: [
          layer('filter-all', 'catalogCategory', 'All products'),
          layer('filter-ceramics', 'catalogCategory', 'Ceramics', { targetCategory: 'Ceramics' }),
          layer('results', 'catalogResults', 'Show all', { description: 'Show fewer' }),
          ...cards,
        ],
      },
    ],
  })
}

async function verifyCatalog(view, catalog) {
  const search = view.getByPlaceholder('Search products')

  const visibleCards = catalog
    .locator(':scope > [data-layout="product"], :scope > .export-catalog-grid > [data-product]')
    .filter({ visible: true })

  const titles = visibleCards.getByRole('heading')
  const count = catalog.getByRole('status')
  const ceramics = catalog.getByRole('button', { name: 'Ceramics' })

  await expect(titles).toHaveText(products.slice(0, 4).map(([title]) => title))
  await expect(count).toHaveText('Showing 4 of 6 products')

  await catalog.getByRole('button', { name: /Show all/ }).click()

  await expect(titles).toHaveCount(6)

  await ceramics.click()

  await expect(titles).toHaveText(['Clay Cup', 'Clay Bowl', 'Clay Plate'])

  await search.fill('  CLAY   BOWL  ')

  await expect(titles).toHaveText(['Clay Bowl'])
  await expect(count).toHaveText('1 product for “CLAY BOWL”')

  await search.fill('tote')

  await expect(titles).toHaveCount(0)

  const clearFilters = catalog.getByRole('button', { name: 'Clear filters' })
  await expect(clearFilters).toHaveCSS('text-decoration-line', 'none')
  await clearFilters.click()

  await expect(search).toHaveValue('')
  await expect(titles).toHaveCount(6)

  await ceramics.click()
  await search.fill('tote')
  await search.press('Enter')

  await expect(titles).toHaveText(['Linen Tote', 'Canvas Tote'])
  await expect(ceramics).toHaveAttribute('aria-pressed', 'false')

  await search.fill('')

  await expect(titles).toHaveCount(6)

  await catalog.getByRole('button', { name: 'Show fewer' }).click()

  await expect(count).toHaveText('Showing 4 of 6 products')

  await view.getByRole('link', { name: 'Open full catalog' }).click()

  await expect(titles).toHaveCount(6)
  await expect(count).toHaveText('6 products')
  await expect(catalog.getByRole('button', { name: /Show all|Show fewer/ })).toBeHidden()
}

async function verifyCarousel(view) {
  const activeSlide = view.locator('.carousel-strip > :not([inert])')

  await expect(activeSlide).toHaveText('Ceramics collection')

  await view.getByRole('button', { name: 'Next slide' }).click()

  await expect(activeSlide).toHaveText('Textiles collection')

  await view.getByRole('button', { name: 'Previous slide' }).click()

  await expect(activeSlide).toHaveText('Ceramics collection')
}

test('Project JSON downloads the current page and can be imported into the editor', async ({
  page,
}) => {
  const project = createProject({
    version: 1,
    nodes: [layer('title', 'heading', 'Exported project')],
  })
  await page.goto('/')
  await importProject(page, project)
  const download = await downloadProjectJson(page)

  expect(download.suggestedFilename()).toBe('canvas.json')

  const restored = parseProjectJson(await readFile(await download.path(), 'utf8'))

  expect(restored?.homePageId).toBe(project.homePageId)
  expect(restored?.pages[0].nodes[0]).toMatchObject(project.pages[0].nodes[0])

  await page.goto('/')
  await importProject(page, restored)
  const canvas = page.frameLocator('iframe[title="Page canvas"]')

  await expect(canvas.getByRole('heading', { name: 'Exported project' })).toBeVisible()
})

test('both web exports preserve carousel navigation and match preview catalog filtering', async ({
  page,
  context,
}, testInfo) => {
  await page.goto('/')
  await importProject(page, catalogProject())
  await page.getByRole('button', { name: 'Editor preview', exact: true }).click()
  const preview = page.frameLocator('iframe[title="Page preview"]')
  await verifyCatalog(preview, preview.locator('[data-storefront-catalog]'))
  await page.getByRole('button', { name: 'Back to editor' }).click()

  const html = await downloadWebExport(page, /HTML website/)
  const vue = await downloadWebExport(page, /Vue source/)

  expect(html['assets/echarts.js']).toBeUndefined()
  expect(vue['public/assets/echarts.js']).toBeUndefined()

  const vueSite = await buildVueAssets(vue, testInfo.outputPath('vue-export'))
  const viewer = await context.newPage()

  for (const site of [html, vueSite]) {
    await openExport(viewer, page.url(), site)
    await verifyCarousel(viewer)
    const catalog = viewer.locator('[data-catalog="catalog"]')
    await viewer.getByText('Jump to catalog', { exact: true }).click()

    await expect(catalog).toBeFocused()

    await verifyCatalog(viewer, catalog)
    await viewer.unrouteAll()
  }
})

test('both web exports load an editable checkout and prevent empty orders', async ({
  page,
  context,
}, testInfo) => {
  const project = createProject({
    version: 1,
    nodes: [
      layer('checkout-link', 'button', 'Checkout', {
        action: { kind: 'checkout', target: 'checkout' },
      }),
    ],
  })
  project.pages.push({
    version: 1,
    id: 'checkout',
    name: 'Checkout',
    slug: 'checkout',
    nodes: [layer('checkout', 'checkoutForm', 'Place order')],
  })
  await page.goto('/')
  await importProject(page, project)
  const html = await downloadWebExport(page, /HTML website/)
  const vue = await downloadWebExport(page, /Vue source/)
  const vueSite = await buildVueAssets(vue, testInfo.outputPath('vue-export'))

  for (const site of [html, vueSite]) {
    const viewer = await context.newPage()

    try {
      await openExport(viewer, page.url(), site)
      await viewer.getByRole('link', { name: 'Checkout' }).click()

      await expect(viewer.locator('[data-demo-checkout]')).toHaveAttribute('aria-busy', 'true')
      await expect(viewer.getByLabel('Full name')).toBeEnabled()

      await viewer.getByLabel('Full name').fill('Taylor Green')

      await expect(viewer.getByText('Add an item to your bag to check out.')).toBeVisible()
      await expect(viewer.getByRole('button', { name: 'Place order' })).toBeDisabled()
    } finally {
      await viewer.close()
    }
  }
})

test('Pasar Sela tablet navigation keeps all links on the same row', async ({
  page,
  context,
  baseURL,
}, testInfo) => {
  await page.goto('/')
  const library = page.getByRole('region', { name: 'Library', exact: true })
  await library.getByRole('button', { name: 'Template', exact: true }).click()
  await library.getByRole('button', { name: 'Use E-commerce template', exact: true }).click()
  await page.getByRole('button', { name: 'Tablet', exact: true }).click()

  async function expectTabletNav(view) {
    const nav = view.locator(
      '[data-section-anchor="pasar-navigation"], [data-anchor="pasar-navigation"]',
    )
    await expect
      .poll(() =>
        nav.evaluate((element) => {
          const links = [...element.querySelectorAll('a, button[data-page-link], summary')]
            .filter((link) => link.matches('summary') || !link.closest('details'))
            .map((link) => link.getBoundingClientRect())
          const bounds = element.getBoundingClientRect()
          return (
            element.ownerDocument.defaultView.innerWidth === 768 &&
            links.length === 4 &&
            Math.max(...links.map(({ top }) => top)) <
              Math.min(...links.map(({ bottom }) => bottom)) &&
            links.every(({ left, right }) => left >= bounds.left - 1 && right <= bounds.right + 1)
          )
        }),
      )
      .toBe(true)
  }

  await expectTabletNav(page.frameLocator('iframe[title="Page canvas"]'))
  for (const [mode, title] of [
    ['Editor preview', 'Page preview'],
    ['Preview', 'Website preview'],
  ]) {
    await page.getByRole('button', { name: mode, exact: true }).click()
    await expectTabletNav(page.frameLocator(`iframe[title="${title}"]`))
    await page.getByRole('button', { name: 'Back to editor', exact: true }).click()
  }

  const html = await downloadWebExport(page, /HTML website/)
  const vue = await downloadWebExport(page, /Vue source/)
  const vueSite = await buildVueAssets(vue, testInfo.outputPath('tablet-navigation-vue'))
  for (const files of [html, vueSite]) {
    const output = await context.newPage()
    await output.setViewportSize({ width: 768, height: 1024 })
    await openExport(output, baseURL, files)
    await expectTabletNav(output)
    const categories = output.locator('[data-anchor="pasar-categories"] > summary')
    await categories.focus()
    await categories.press('Enter')
    await expect(categories.locator('..')).toHaveAttribute('open', '')
    await categories.press('Enter')
    await expect(categories.locator('..')).not.toHaveAttribute('open', '')
    await output.close()
  }
})

test('Pasar Sela shop filters scroll in a single row at tablet and mobile widths', async ({
  page,
  context,
  baseURL,
}, testInfo) => {
  await page.goto('/')
  const library = page.getByRole('region', { name: 'Library', exact: true })
  await library.getByRole('button', { name: 'Template', exact: true }).click()
  await library.getByRole('button', { name: 'Use E-commerce template', exact: true }).click()
  const pageSelect = page
    .getByRole('region', { name: 'Pages' })
    .getByRole('combobox', { name: 'Page' })
  await pageSelect.selectOption({ label: 'Semua produk' })
  await page.getByRole('button', { name: 'Tablet', exact: true }).click()

  async function expectScrollableFilters(view) {
    const row = view.locator(
      '[data-section-anchor="pasar-shop-filters"] > .canvas-list-wrap > .canvas-items, [data-anchor="pasar-shop-filters"]',
    )
    await expect(row).toHaveCSS('flex-wrap', 'nowrap')
    await expect(row).toHaveCSS('overflow-x', 'auto')
    await expect(row.getByRole('button', { name: 'Semua produk', exact: true })).toHaveAttribute(
      'aria-pressed',
      'true',
    )
    await expect
      .poll(() =>
        row.evaluate((element) => {
          element.scrollLeft = element.scrollWidth
          const filters = [...element.querySelectorAll('.catalog-chip')]
          const first = filters[0]?.getBoundingClientRect()
          const end = filters.at(-1)?.getBoundingClientRect()
          return (
            first &&
            end &&
            element.scrollLeft > 0 &&
            Math.abs(first.top - end.top) < 1 &&
            end.right <= element.getBoundingClientRect().right + 1
          )
        }),
      )
      .toBe(true)
  }

  await expectScrollableFilters(page.frameLocator('iframe[title="Page canvas"]'))
  for (const [mode, title] of [
    ['Editor preview', 'Page preview'],
    ['Preview', 'Website preview'],
  ]) {
    await page.getByRole('button', { name: mode, exact: true }).click()
    await expectScrollableFilters(page.frameLocator(`iframe[title="${title}"]`))
    await page.getByRole('button', { name: 'Back to editor', exact: true }).click()
  }

  const html = await downloadWebExport(page, /HTML website/)
  const vue = await downloadWebExport(page, /Vue source/)
  const vueSite = await buildVueAssets(vue, testInfo.outputPath('scrollable-filters-vue'))
  for (const files of [html, vueSite]) {
    const output = await context.newPage()
    await output.setViewportSize({ width: 768, height: 1024 })
    await openExport(output, baseURL, files)
    await output.getByRole('link', { name: 'Semua kategori', exact: true }).click()
    await expectScrollableFilters(output)
    await output.setViewportSize({ width: 390, height: 844 })
    await expectScrollableFilters(output)
    await output.setViewportSize({ width: 1440, height: 900 })
    const filters = output.locator('[data-anchor="pasar-shop-filters"]')
    await expect.poll(() => filters.evaluate((row) => row.scrollWidth - row.clientWidth)).toBe(0)
    await output.close()
  }
})

test('Pasar Sela category and purchase layouts match Preview in both exports', async ({
  page,
  context,
}, testInfo) => {
  const project = JSON.parse(
    await readFile(new URL('../../public/examples/pasar-sela.json', import.meta.url), 'utf8'),
  )

  const header = project.sharedSections.find(({ id }) => id === 'sela-header')
  const navigation = header.children.find(({ id }) => id === 'sela-navigation')
  navigation.props.mobileNavigation = 'drawer'
  await page.goto('/')
  await importJson(page, JSON.stringify(project))
  await page.getByRole('button', { name: 'Editor preview', exact: true }).click()
  const preview = page.frameLocator('iframe[title="Page preview"]')
  await expectCategorySectionAboveProducts(preview)
  await expectDesktopStoreNavigation(preview)
  await page.getByRole('button', { name: 'Tablet', exact: true }).click()
  await verifyPasarSelaTabletCarousel(preview)
  await page.getByRole('button', { name: 'Mobile', exact: true }).click()
  await verifyPasarSelaMobileHome(preview, page)
  await verifyPasarSelaMobileShop(preview)
  await page.getByRole('button', { name: 'Desktop', exact: true }).click()
  await preview.getByRole('link', { name: 'View details for Saku Sling Pack' }).first().click()

  async function verifyProduct(view) {
    await expect(
      view
        .locator('[data-product-page]')
        .getByRole('heading', { name: 'Saku Sling Pack', exact: true }),
    ).toBeVisible()
    await expect(
      view.getByText('$6.00 standard delivery. Free on orders of $100.00 or more.'),
    ).toBeVisible()
    await expect(
      view.getByText('Tas selempang ringan dengan saku ritsleting untuk membawa barang penting.'),
    ).toBeVisible()

    const related = view.getByRole('region', { name: 'More from the store' })
    const photos = related.locator('.product-related-card img')
    await expect(photos).toHaveCount(4)
    await expect(photos.first()).toHaveCSS('padding', '0px')

    const footer = view.locator(
      'footer:is([data-anchor="pasar-footer"], [data-section-anchor="pasar-footer"]):visible',
    )
    const relatedBox = await related.boundingBox()
    const footerBox = await footer.boundingBox()
    expect(footerBox.x).toBeCloseTo(relatedBox.x, 0)
    expect(footerBox.width).toBeCloseTo(relatedBox.width, 0)
    expect(footerBox.y - (relatedBox.y + relatedBox.height)).toBeGreaterThanOrEqual(16)

    const panel = view.getByRole('complementary', { name: 'Purchase options' })

    await expect(panel.getByRole('heading', { name: 'Order this item' })).toBeVisible()
    await expect(panel.getByText('12 in stock')).toBeVisible()
    await expect(panel.getByText('Pay on delivery')).toBeVisible()
    await expect(panel.getByText('$22.00', { exact: true })).toBeVisible()

    await panel.getByRole('button', { name: 'Increase quantity' }).click()

    await expect(panel.locator('output')).toHaveText('2')
    await expect(panel.getByText('$44.00', { exact: true })).toBeVisible()

    return panel
  }

  await verifyProduct(preview)
  await page.getByRole('button', { name: 'Back to editor' }).click()
  const html = await downloadWebExport(page, /HTML website/)
  const vue = await downloadWebExport(page, /Vue source/)
  const vueSite = await buildVueAssets(vue, testInfo.outputPath('vue-export'))

  for (const site of [html, vueSite]) {
    const viewer = await context.newPage()

    try {
      await openExport(viewer, page.url(), site)
      await expectCategorySectionAboveProducts(viewer)
      await expectDesktopStoreNavigation(viewer)
      const desktopViewport = viewer.viewportSize()
      await viewer.setViewportSize({ width: 768, height: 1024 })
      await verifyPasarSelaTabletCarousel(viewer)
      await viewer.setViewportSize({ width: 390, height: 844 })
      await verifyPasarSelaMobileHome(viewer, viewer)
      await verifyPasarSelaMobileShop(viewer)
      await viewer.setViewportSize(desktopViewport)

      await viewer.getByRole('link', { name: 'Bantuan', exact: true }).first().click()
      await expect(
        viewer
          .locator('[data-anchor="pasar-help"]')
          .getByRole('heading', { name: 'Bantuan pelanggan' }),
      ).toBeVisible()
      const search = viewer.getByPlaceholder('Cari headphone, sneakers, atau tumbler')
      await expect(search).toBeHidden()
      await viewer.setViewportSize({ width: 390, height: 844 })
      await expect(search).toBeHidden()
      await viewer.setViewportSize(desktopViewport)
      await viewer.goBack()
      await expect(search).toBeVisible()

      await viewer.getByRole('link', { name: 'View Saku Sling Pack' }).first().click()

      if (site === html) {
        await expect(viewer).toHaveURL(/product\.html\?slug=sela-sling$/)
      }

      const panel = await verifyProduct(viewer)
      await panel.getByRole('button', { name: 'Tambah ke keranjang' }).click()

      await expect(panel.getByText(/2 in your bag/)).toBeVisible()

      await viewer
        .getByRole('link', { name: /Keranjang/ })
        .first()
        .click()
      const items = viewer.getByRole('list', { name: 'Items in your bag' })

      await expect(items.getByText('Saku Sling Pack')).toBeVisible()
      await expect(items.getByText('$44.00')).toBeVisible()
      await expect
        .poll(() => items.locator('img').evaluate((image) => image.naturalWidth))
        .toBeGreaterThan(0)

      await items.getByRole('button', { name: 'Add one Saku Sling Pack' }).click()

      await expect(items.getByText('$66.00')).toBeVisible()

      await viewer.reload()

      await expect(items.getByText('$66.00')).toBeVisible()

      await items.getByRole('button', { name: 'Remove one Saku Sling Pack' }).click()

      await expect(items.getByText('$44.00')).toBeVisible()

      await viewer.getByRole('link', { name: 'Lanjut ke checkout' }).click()

      await expect(viewer.getByRole('heading', { name: 'Checkout' })).toBeVisible()
      await expect(viewer.locator('[data-cart-subtotal]')).toHaveText('$44.00')

      await viewer
        .getByRole('link', { name: /Keranjang/ })
        .first()
        .click()
      await viewer.getByRole('link', { name: 'Lanjut belanja' }).click()
      await viewer.getByRole('link', { name: 'View Rona Wireless Headphones' }).first().click()

      await expect(
        viewer.locator('[data-product-page]').getByRole('heading', {
          name: 'Rona Wireless Headphones',
          exact: true,
        }),
      ).toBeVisible()
      await expect(
        viewer.getByText(
          'Headphone nirkabel dengan bantalan lembut untuk mendengarkan musik sehari-hari.',
        ),
      ).toBeVisible()
      await expect(panel.getByText('$39.00', { exact: true })).toBeVisible()
      await expect(panel.locator('output')).toHaveText('1')

      await panel.getByRole('button', { name: 'Buy now' }).click()

      await expect(viewer.getByRole('heading', { name: 'Checkout' })).toBeVisible()
      await expect(viewer.locator('[data-cart-subtotal]')).toHaveText('$39.00')

      const header = await viewer.locator('.layout-storeHeader').boundingBox()

      const checkoutLayout = await viewer
        .locator('.layout-split')
        .filter({ has: viewer.locator('[data-demo-checkout]') })
        .boundingBox()

      expect(checkoutLayout.x).toBeCloseTo(header.x, 0)
      expect(checkoutLayout.width).toBeCloseTo(header.width, 0)
      await expect(viewer.getByRole('link', { name: 'Back to bag' })).toBeVisible()

      await fillExportDelivery(viewer, 'invalid')
      await viewer.getByLabel('Email', { exact: true }).press('Enter')

      await expect(viewer.getByLabel('Email', { exact: true })).toBeFocused()
      await expect(viewer.getByRole('alert')).toContainText('Enter a valid email address.')

      await viewer.getByLabel('Email', { exact: true }).fill('taylor@example.test')
      await viewer.getByRole('button', { name: 'Buat pesanan' }).click()

      await expect(viewer.getByRole('heading', { name: 'Demo order placed' })).toBeFocused()
      await expect(viewer.locator('[data-checkout-receipt-total]')).toHaveText('$45.00')

      await viewer.getByRole('link', { name: 'Back to bag' }).click()

      await expect(items.getByText('$44.00')).toBeVisible()
      await expect(items.getByText('Rona Wireless Headphones')).toHaveCount(0)

      if (site === html) {
        await viewer.goto(new URL('product.html?slug=missing', viewer.url()).href)

        await expect(viewer.getByRole('heading', { name: 'Product unavailable' })).toBeVisible()
      }
    } finally {
      await viewer.close()
    }
  }
})

async function fillExportDelivery(viewer, email) {
  await viewer.getByLabel('Full name').fill('Taylor Green')
  await viewer.getByLabel('Email', { exact: true }).fill(email)
  await viewer.getByLabel('Street address').fill('25 Oak Lane')
  await viewer.getByLabel('City', { exact: true }).fill('Portland')
  await viewer.getByLabel('Postal code').fill('97201')
}

test('the Dovetail House header aligns the bag and brand in Preview and both exports', async ({
  page,
  context,
}, testInfo) => {
  const project = await readFile(
    new URL('../../public/examples/dovetail-house.json', import.meta.url),
  )
  await page.goto('/')
  await importJson(page, project, 'dovetail-house.json')

  const html = await downloadWebExport(page, /HTML website/)
  const vue = await downloadWebExport(page, /Vue source/)
  const vueSite = await buildVueAssets(vue, testInfo.outputPath('vue-dovetail-header'))

  await page.getByRole('button', { name: 'Editor preview', exact: true }).click()
  const preview = page.frameLocator('iframe[title="Page preview"]')

  async function headerLayout(view) {
    const headline = view.getByRole('heading', { name: 'Dovetail House', level: 1 })

    return headline.evaluate((heading) => {
      const window = heading.ownerDocument.defaultView
      const header = heading.closest('header')
      const bag = [...header.querySelectorAll('button, a')].find((node) =>
        node.textContent.includes('Bag'),
      )

      return {
        viewport: { width: window.innerWidth, height: window.innerHeight },
        fontSize: window.getComputedStyle(heading).fontSize,
        bagHeight: bag.offsetHeight,
        bagInset: header.getBoundingClientRect().right - bag.getBoundingClientRect().right,
      }
    })
  }

  for (const device of ['Desktop', 'Mobile']) {
    await page.getByRole('button', { name: device, exact: true }).click()
    const reference = await headerLayout(preview)

    for (const site of [html, vueSite]) {
      const viewer = await context.newPage()
      await viewer.setViewportSize(reference.viewport)

      try {
        await openExport(viewer, page.url(), site)
        const exported = await headerLayout(viewer)

        expect(exported.bagInset).toBeCloseTo(reference.bagInset, 0)
        expect(exported.fontSize).toBe(reference.fontSize)
        expect(exported.bagHeight).toBe(reference.bagHeight)
      } finally {
        await viewer.close()
      }
    }
  }
})

test('the shopping bag fits a portrait product photo in Preview and both exports', async ({
  page,
  context,
}, testInfo) => {
  const fieldwork = JSON.parse(
    await readFile(
      new URL('../../public/examples/fieldwork-market-pages.json', import.meta.url),
      'utf8',
    ),
  )
  const vase = fieldwork.products.find(({ sku }) => sku === 'terra-vase')
  const addToBagLabel = `Add ${vase.name} to bag`
  const project = createProject({
    version: 1,
    nodes: [
      {
        ...layer('vase', 'container', '', { layout: 'product', catalogProductId: vase.id }),
        children: [
          layer('vase-photo', 'image', vase.name, { imageSource: vase.photo.source }),
          layer('vase-name', 'heading', vase.name),
          layer('vase-price', 'productPrice', vase.price),
          layer('vase-buy', 'productBuy', addToBagLabel, { sku: vase.sku, title: vase.name }),
        ],
      },
      layer('open-bag', 'button', 'Open bag', { action: { kind: 'openBag', target: 'bag' } }),
    ],
  })
  project.products.push(vase)
  project.pages.push({
    version: 1,
    id: 'bag',
    slug: 'bag',
    name: 'Shopping bag',
    nodes: [layer('cart-items', 'cartItems', 'Your bag is empty.')],
  })

  async function openBag(view) {
    await view.getByRole('button', { name: addToBagLabel }).click()
    await view
      .getByRole('button', { name: /^Open bag/ })
      .or(view.getByRole('link', { name: /^Open bag/ }))
      .click()
  }

  async function expectThumbnailSize(thumbnail, pixels) {
    await expect.poll(() => thumbnail.evaluate((image) => image.naturalHeight)).toBe(470)
    await expect(thumbnail).toHaveCSS('object-fit', 'contain')
    await expect(thumbnail).toHaveCSS('width', pixels)
    await expect(thumbnail).toHaveCSS('height', pixels)
  }

  await page.goto('/')
  await importProject(page, project)
  const html = await downloadWebExport(page, /HTML website/)
  const vue = await downloadWebExport(page, /Vue source/)
  const vueSite = await buildVueAssets(vue, testInfo.outputPath('vue-bag-thumbnail'))

  await page.getByRole('button', { name: 'Editor preview', exact: true }).click()
  const preview = page.frameLocator('iframe[title="Page preview"]')
  await openBag(preview)
  const previewThumbnail = preview
    .getByRole('listitem')
    .filter({ hasText: vase.name })
    .locator('img')

  await expectThumbnailSize(previewThumbnail, '80px')
  await page.getByRole('button', { name: 'Mobile', exact: true }).click()
  await expectThumbnailSize(previewThumbnail, '64px')

  for (const site of [html, vueSite]) {
    const viewer = await context.newPage()

    try {
      await openExport(viewer, page.url(), site)
      await openBag(viewer)
      const thumbnail = viewer.getByRole('list', { name: 'Items in your bag' }).locator('img')

      await expectThumbnailSize(thumbnail, '80px')
      await viewer.setViewportSize({ width: 390, height: 844 })
      await expectThumbnailSize(thumbnail, '64px')
    } finally {
      await viewer.close()
    }
  }
})

test('both exports can be verified at the selected page and device size', async ({
  page,
  context,
}, testInfo) => {
  const project = await readFile(new URL('../../public/examples/pasar-sela.json', import.meta.url))
  await page.goto('/')
  await importJson(page, project)
  await page.getByRole('combobox', { name: 'Page', exact: true }).selectOption('shop')
  await page.getByRole('button', { name: 'Mobile', exact: true }).click()
  const html = await downloadWebExport(page, /HTML website/)

  expect(html['verify.html']).toBeDefined()

  const vue = await downloadWebExport(page, /Vue source/)
  const vueSite = await buildVueAssets(vue, testInfo.outputPath('verify-vue'))

  expect(vueSite['verify.html']).toBeDefined()

  for (const site of [html, vueSite]) {
    const viewer = await context.newPage()

    try {
      await openExport(viewer, page.url(), site, 'verify.html')
      const device = viewer.getByRole('combobox', { name: 'Device' })
      const pages = viewer.getByRole('combobox', { name: 'Page' })
      const stage = viewer.locator('iframe[title="Exported site"]')
      const siteFrame = stage.contentFrame()

      await expect(device).toHaveValue('Mobile')
      await expect(stage).toHaveAttribute('width', '390')
      await expect(pages.locator('option:checked')).toHaveText('Semua produk')
      await expect(
        siteFrame.getByRole('heading', { name: 'Semua produk', exact: true }),
      ).toBeVisible()

      await siteFrame.getByRole('link', { name: 'View Saku Sling Pack' }).first().click()

      await expect(
        siteFrame.getByRole('heading', { name: 'Saku Sling Pack', exact: true }),
      ).toBeVisible()
      await expect(pages.locator('option:checked')).toHaveText('Saku Sling Pack')

      await siteFrame.getByRole('link', { name: 'Keranjang' }).first().click()

      await expect(siteFrame.getByRole('heading', { name: 'Your shopping bag' })).toBeVisible()

      await device.selectOption('Tablet')

      await expect(stage).toHaveAttribute('width', '768')
      await expect(siteFrame.getByRole('heading', { name: 'Your shopping bag' })).toBeVisible()
    } finally {
      await viewer.close()
    }
  }
})

test('the Searchable table block accepts pasted records and works in both exports', async ({
  page,
  context,
}, testInfo) => {
  await page.goto('/')
  const library = page.getByRole('region', { name: 'Library', exact: true })
  await library.getByRole('button', { name: 'Blocks', exact: true }).click()
  await library.getByRole('searchbox', { name: 'Search library' }).fill('Searchable table')
  const block = library.getByRole('button', { name: 'Add Searchable table', exact: true })

  await expect(block).toBeVisible({ timeout: 1500 })

  await block.press('Enter')
  await block.press('Enter')
  const canvas = page.frameLocator('iframe[title="Page canvas"]')
  const tables = canvas.locator('[data-node-id][data-component="dataTable"]')

  await expect(tables).toHaveCount(2)

  const ids = await tables.evaluateAll((nodes) => nodes.map((node) => node.dataset.nodeId))

  expect(new Set(ids).size).toBe(2)

  await page.getByRole('button', { name: 'Undo', exact: true }).click()

  await expect(tables).toHaveCount(1)

  await tables.locator('.select-action').press('Enter')
  await page.getByRole('button', { name: 'Edit table data' }).click()
  const dialog = page.getByRole('dialog', { name: 'Table data', exact: true })

  const records = [
    'Order\tCustomer\tStatus\tDate\tTotal (USD)\tItems\tShipping address\tPayment method',
    '#4148\tFarid Hakim\tTo pack\t2026-12-22\t78.00\t2 × Rona Wireless Headphones\tBandung\tPay on delivery',
    '#4147\tMira Anggraini\tReady to ship\t2026-12-22\t56.00\t4 × Pagi Mug Matcha\tBogor\tBank transfer',
    '#4146\tReza Malik\tShipped\t2026-12-22\t64.00\t2 × Nadi Speaker Mini\tJakarta\tBank transfer',
    '#4145\tHana Karim\tTo pack\t2026-12-21\t24.00\t1 × Saku Tote Navy\t12 Jalan Pagi, Bandung\tPay on delivery',
    '#4144\tAyu Kartika\tAwaiting payment confirmation\t2026-12-21\t32.00\t1 × Nadi Speaker Mini\tSurabaya\tPay on delivery',
  ].join('\n')
  await dialog
    .getByRole('button', { name: /Paste an Excel range with headers here/ })
    .evaluate((element, value) => {
      const browser = element.ownerDocument.defaultView
      const transfer = new browser.DataTransfer()
      transfer.setData('text/plain', value)
      element.dispatchEvent(
        new browser.ClipboardEvent('paste', { bubbles: true, clipboardData: transfer }),
      )
    }, records)
  await dialog.getByRole('button', { name: 'Save data' }).click()

  await page.getByRole('checkbox', { name: 'Open row details', exact: true }).check()
  await page
    .getByLabel('Detail-only columns (comma-separated)', { exact: true })
    .fill('Items, Shipping address, Payment method')

  const filterSetting = page.getByRole('checkbox', { name: 'Show status filters' })

  await expect(filterSetting).toBeChecked()

  const canvasFilters = canvas.getByRole('group', { name: 'Filter by status' })
  await filterSetting.uncheck()

  await expect(canvasFilters).toBeHidden()

  await filterSetting.check()

  await expect(canvasFilters).toBeVisible()

  await page.getByRole('button', { name: 'Design', exact: true }).click()
  const detailsLayout = page.getByRole('region', { name: 'Row details layout' })
  const summaryColumns = detailsLayout.getByRole('combobox', { name: 'Summary columns' })

  await expect(summaryColumns).toHaveValue('2', { timeout: 3000 })

  await summaryColumns.selectOption('1')
  await page.getByRole('button', { name: 'Undo', exact: true }).click()

  await expect(summaryColumns).toHaveValue('2')

  await detailsLayout.getByRole('combobox', { name: 'Detail columns' }).selectOption('2')
  await detailsLayout
    .getByRole('combobox', { name: 'Full-width summary field' })
    .selectOption('Customer')
  const saved = await downloadProjectJson(page)
  await importJson(page, await readFile(await saved.path()))

  async function verify(view) {
    const table = view.getByRole('table')
    const firstRecord = table.locator('tbody tr').first()

    await expect(firstRecord).toHaveCSS('display', 'grid')
    await expect(firstRecord.getByRole('cell')).toHaveCount(5)

    const packBadge = table.locator('[data-status-tone="amber"]').first()

    await expect(packBadge).toHaveText('To pack')
    await expect(packBadge).toHaveCSS('background-color', 'rgb(255, 241, 207)')
    await expect(table.locator('[data-status-tone="blue"]')).toHaveText('Ready to ship')
    await expect(table.locator('[data-status-tone="green"]')).toHaveText('Shipped')
    await expect(table.locator('[data-status-tone="neutral"]')).toHaveText(
      'Awaiting payment confirmation',
    )

    const statusCell = firstRecord.getByRole('cell', { name: 'To pack', exact: true })

    await expect(statusCell).toHaveCSS('grid-row-start', '1')

    const [orderBox, statusBox] = await Promise.all([
      firstRecord.getByRole('cell', { name: '#4148', exact: true }).boundingBox(),
      statusCell.boundingBox(),
    ])

    expect(statusBox.x).toBeGreaterThan(orderBox.x)

    const date = firstRecord.getByRole('cell', { name: '2026-12-22', exact: true })

    await expect(date.locator('[data-column-label="Date"]')).toBeVisible()

    const customer = firstRecord.getByRole('cell', { name: 'Farid Hakim', exact: true })

    await expect(customer.locator('[data-column-label="Customer"]')).toBeVisible()
    await expect(customer).toHaveCSS('grid-column-end', '-1')
    await expect(firstRecord.getByRole('cell', { name: '78.00', exact: true })).toBeInViewport()
    await expect(table.getByRole('cell', { name: 'Mira Anggraini', exact: true })).toBeVisible()

    const filters = view.getByRole('group', { name: 'Filter by status' })
    const all = filters.getByRole('button', { name: 'All statuses' })
    const toPack = filters.getByRole('button', { name: 'To pack' })

    await expect(all).toHaveAttribute('aria-pressed', 'true')
    await expect(filters.getByRole('button')).toHaveCount(5)
    await expect(filters).toHaveCSS('flex-wrap', 'nowrap', { timeout: 3000 })
    await expect(filters).toHaveCSS('overflow-x', 'auto')

    const awaitingPayment = filters.getByRole('button', { name: 'Awaiting payment confirmation' })

    await expect
      .poll(() =>
        filters.evaluate((row) => {
          row.scrollLeft = row.scrollWidth

          return row.scrollLeft
        }),
      )
      .toBeGreaterThan(0)

    await awaitingPayment.press('Enter')

    await expect(awaitingPayment).toHaveAttribute('aria-pressed', 'true')
    await expect(table.locator('tbody tr:visible')).toHaveCount(1)

    await toPack.press('Enter')

    await expect(toPack).toHaveAttribute('aria-pressed', 'true')
    await expect(table.locator('tbody tr:visible')).toHaveCount(2)

    const search = view.getByRole('searchbox', { name: 'Search records' })
    await search.fill('Mira')
    await search.press('Enter')

    await expect(view.getByText('No table rows match your filters.')).toBeVisible()
    await expect(toPack).toHaveAttribute('aria-pressed', 'true')

    await all.click()

    await expect(table.locator('tbody tr:visible')).toHaveCount(1)
    await expect(table.getByRole('cell', { name: 'Mira Anggraini', exact: true })).toBeVisible()

    await search.fill('')
    await search.press('Enter')
    await toPack.click()

    await expect(table.getByRole('cell', { name: 'Mira Anggraini', exact: true })).toBeHidden()
    await expect(table.getByRole('button', { name: /^Total\b/ })).toBeHidden()

    const sortBy = view.getByRole('combobox', { name: 'Sort by' })
    await sortBy.selectOption({ label: 'Total (USD) · Ascending' })

    await expect(table.locator('tbody tr:visible').first()).toContainText('#4145')

    await sortBy.selectOption({ label: 'Total (USD) · Descending' })

    await expect(table.locator('tbody tr:visible').first()).toContainText('#4148')

    await sortBy.selectOption({ label: 'Original order' })

    await expect(table.locator('tbody tr:visible').first()).toContainText('#4148')

    await sortBy.selectOption({ label: 'Total (USD) · Ascending' })

    await expect(table.locator('tbody tr:visible').first()).toContainText('#4145')

    await search.fill('Hana')
    await search.press('Enter')
    const order = table.getByRole('button', { name: '#4145', exact: true })
    await order.press('Enter')
    const detail = view.getByRole('dialog', { name: '#4145', exact: true })
    const summary = detail.locator('.record-details-summary')
    const fields = detail.locator('.record-details-extra')

    await expect(summary.getByText('Hana Karim', { exact: true }).locator('..')).toHaveCSS(
      'grid-column-end',
      '-1',
    )
    await expect(fields).toHaveCSS('grid-template-columns', /^\d+(?:\.\d+)?px \d+(?:\.\d+)?px$/)
    await expect(detail.getByText('1 × Saku Tote Navy', { exact: true })).toBeVisible()
    await expect(detail.getByText('12 Jalan Pagi, Bandung', { exact: true })).toBeVisible()
    await expect(detail.getByText('Pay on delivery', { exact: true })).toBeVisible()
    await expect(detail.getByText('24.00', { exact: true })).toBeVisible()
    await expect(
      detail.evaluate((dialog) => Math.round(dialog.getBoundingClientRect().width)),
    ).resolves.toBe(390)

    await detail.getByRole('button', { name: 'Back to list', exact: true }).click()

    await expect(detail).toBeHidden()
    await expect(order).toBeFocused()
    await expect(search).toHaveValue('Hana')
    await expect(toPack).toHaveAttribute('aria-pressed', 'true')
    await expect(sortBy).toHaveValue('4:ascending')

    await search.fill('Mira')
    await search.press('Enter')
    const clear = view.getByRole('button', { name: 'Clear filters', exact: true })

    await expect(clear).toBeVisible()

    await clear.press('Enter')

    await expect(clear).toBeHidden()
    await expect(search).toHaveValue('')
    await expect(all).toHaveAttribute('aria-pressed', 'true')
    await expect(all).toBeFocused()
    await expect(table.locator('tbody tr:visible')).toHaveCount(5)
    await expect(table.locator('tbody tr:visible').first()).toContainText('#4145')
  }

  await page.getByRole('button', { name: 'Mobile', exact: true }).click()
  await page.getByRole('button', { name: 'Editor preview', exact: true }).click()
  const preview = page.frameLocator('iframe[title="Page preview"]')
  await verify(preview)
  await page.getByRole('button', { name: 'Desktop', exact: true }).click()

  await expect(preview.locator('tbody tr').first()).toHaveCSS('display', 'table-row')
  await expect(preview.getByRole('combobox', { name: 'Sort by' })).toBeHidden()
  await expect(preview.getByRole('button', { name: /^Total\b/ })).toBeVisible()

  await page.getByRole('button', { name: 'Back to editor' }).click()

  const html = await downloadWebExport(page, /HTML website/)
  const vue = await downloadWebExport(page, /Vue source/)
  const vueSite = await buildVueAssets(vue, testInfo.outputPath('searchable-table-vue'))

  for (const files of [html, vueSite]) {
    const viewer = await context.newPage()

    try {
      await viewer.setViewportSize({ width: 390, height: 844 })
      await openExport(viewer, page.url(), files)
      await verify(viewer)
      await viewer.setViewportSize({ width: 1280, height: 900 })

      await expect(viewer.locator('tbody tr').first()).toHaveCSS('display', 'table-row')
    } finally {
      await viewer.close()
    }
  }
})

test('shared Pasar Sela cards retain mobile title and gap edits in both exports', async ({
  page,
  context,
}, testInfo) => {
  const project = await readFile(new URL('../../public/examples/pasar-sela.json', import.meta.url))
  await page.goto('/')
  await importJson(page, project)
  await page.getByRole('button', { name: 'Mobile', exact: true }).click()
  await page.getByRole('button', { name: 'Reuse', exact: true }).click()
  await page
    .getByRole('button', { name: 'Edit main component for Pasar Sela product card' })
    .click()
  await page
    .locator('[data-layer-row="sela-product-card-root-name"] > button[aria-pressed]')
    .click()

  const inspector = page.getByRole('region', { name: 'Properties', exact: true })
  await inspector.getByRole('button', { name: 'Design', exact: true }).click()
  await inspector.getByRole('combobox', { name: 'Apply styles to' }).selectOption('mobile')
  await inspector.getByLabel('Text wrapping').selectOption('wrap')
  await page.locator('[data-layer-row="sela-product-card-root"] > button[aria-pressed]').click()

  await expect(inspector.getByRole('combobox', { name: 'Container layout' })).toBeHidden()

  const gap = inspector.getByRole('spinbutton', { name: 'Vertical gap' })
  await gap.fill('12')
  await gap.press('Tab')
  await page.getByRole('button', { name: 'Apply changes' }).click()

  const saved = await downloadProjectJson(page)
  await importJson(page, await readFile(await saved.path()))
  await page.getByRole('button', { name: 'Editor preview', exact: true }).click()
  const preview = page.frameLocator('iframe[title="Page preview"]')
  await expectPasarSelaCardStyle(preview, 'normal')
  await preview.getByRole('link', { name: 'Semua kategori' }).click()
  await expectPasarSelaCardStyle(preview, 'normal')
  await page.getByRole('button', { name: 'Desktop', exact: true }).click()
  await expectPasarSelaCardStyle(preview, 'nowrap')
  await page.getByRole('button', { name: 'Back to editor' }).click()

  const html = await downloadWebExport(page, /HTML website/)
  const vue = await downloadWebExport(page, /Vue source/)
  const vueSite = await buildVueAssets(vue, testInfo.outputPath('vue-export'))

  for (const site of [html, vueSite]) {
    const viewer = await context.newPage()

    try {
      await openExport(viewer, page.url(), site)
      await expectPasarSelaCardStyle(viewer, 'nowrap')
      await viewer.setViewportSize({ width: 390, height: 844 })
      await expectPasarSelaCardStyle(viewer, 'normal')
      await viewer.getByRole('link', { name: 'Semua kategori' }).click()
      await expectPasarSelaCardStyle(viewer, 'normal')
    } finally {
      await viewer.close()
    }
  }
})

async function expectPasarSelaCardStyle(view, wrapping) {
  const title = view.getByRole('heading', { name: 'Rona Wireless Headphones' }).first()

  await expect(title).toHaveCSS('white-space', wrapping)

  const card = title.locator(
    'xpath=ancestor::*[contains(@class, "product-card-layout") or contains(@class, "layout-product")][1]',
  )

  if (wrapping === 'normal') {
    await expect(card).toHaveCSS('row-gap', '12px')
  } else {
    await expect(card).not.toHaveCSS('row-gap', '12px')
  }
}

async function verifyPasarSelaMobileShop(view) {
  const sharedHeadingSize = await view
    .getByRole('heading', { name: 'Rona Wireless Headphones' })
    .first()
    .evaluate((heading) => heading.ownerDocument.defaultView.getComputedStyle(heading).fontSize)
  await view.getByRole('link', { name: 'Semua kategori' }).click()
  const all = view.getByRole('button', { name: 'Semua produk', exact: true })
  const audio = view.getByRole('button', { name: 'Audio', exact: true })
  const decor = view.getByRole('button', { name: 'Dekorasi', exact: true })

  expect((await all.boundingBox()).y).toBe((await decor.boundingBox()).y)

  await decor.focus()

  await expect(decor).toBeInViewport({ ratio: 0.9 })

  await audio.click()

  await expect(audio).toHaveAttribute('aria-pressed', 'true')

  const headphones = view.getByRole('heading', { name: 'Rona Wireless Headphones' })
  const bag = view.getByRole('heading', { name: 'Saku Sling Pack' })

  await expect(headphones).toBeVisible()
  await expect(headphones).toHaveCSS('font-size', sharedHeadingSize)
  await expect(headphones).toHaveCSS('text-overflow', 'ellipsis')
  await expect(bag).toBeHidden()

  const photo = await view.getByRole('img', { name: 'Rona Wireless Headphones' }).boundingBox()

  expect((await headphones.boundingBox()).x).toBeGreaterThanOrEqual(photo.x + photo.width)

  await all.click()

  await expect(bag).toBeVisible()
  expect((await headphones.boundingBox()).y).toBe((await bag.boundingBox()).y)

  await view.getByRole('button', { name: 'Open menu' }).click()
  await view.getByRole('dialog', { name: 'Menu' }).getByRole('link', { name: 'Beranda' }).click()

  await expect(view.getByRole('dialog', { name: 'Menu' })).toBeHidden()
}

async function expectDesktopStoreNavigation(view) {
  await expect(view.getByRole('button', { name: 'Open menu' })).toBeHidden()

  const nav = view.getByRole('navigation')

  await expect(nav.getByRole('link', { name: 'Beranda', exact: true })).toBeVisible()
  await expect(nav.getByRole('link', { name: 'Bantuan', exact: true })).toBeVisible()
  await expect(
    pasarPromo(view).getByRole('button', { name: 'Next slide', exact: true }),
  ).toBeVisible()
}

function pasarPromo(view) {
  return view.locator(
    ':is([data-anchor="pasar-home-promo"], [data-section-anchor="pasar-home-promo"])',
  )
}

async function verifyPasarSelaTabletCarousel(view) {
  const promo = pasarPromo(view)
  const track = promo.locator('.carousel-viewport, [data-carousel-strip]')
  const nextProduct = promo.locator('h3', { hasText: 'Teduh Daily Sunscreen' })

  await expect(promo.locator('.carousel-navigation')).toBeHidden()
  await track.scrollIntoViewIfNeeded()

  for (const name of ['Rona Wireless Headphones', 'Saku Sling Pack', 'Pagi Tumbler 500 ml']) {
    await expect(promo.getByRole('heading', { name, exact: true })).toBeInViewport({ ratio: 0.95 })
  }

  await expect(nextProduct).not.toBeInViewport()
  await track.press('ArrowRight')
  await expect(nextProduct).toBeInViewport({ ratio: 0.95 })
  await track.press('Home')
  await expect(nextProduct).not.toBeInViewport()
  await expect.poll(() => track.evaluate((strip) => strip.scrollLeft)).toBeLessThan(1)
}

async function verifyPasarSelaMobileHome(view, page) {
  const openMenu = view.getByRole('button', { name: 'Open menu' })
  const drawer = view.getByRole('dialog', { name: 'Menu' })

  await expect(openMenu).toBeVisible()
  await expect(view.getByRole('link', { name: 'Beranda', exact: true })).toBeHidden()

  const header = view.locator(
    ':is([data-anchor="pasar-header"], [data-section-anchor="pasar-header"])',
  )

  const bag = header
    .getByRole('link', { name: /^Keranjang/ })
    .or(header.getByRole('button', { name: /^Keranjang/ }))

  await expect(bag).toBeVisible()
  await expect(view.getByPlaceholder('Cari headphone, sneakers, atau tumbler')).toBeVisible()

  await openMenu.click()

  await expect(drawer).toBeVisible()
  await expect(openMenu).toHaveAttribute('aria-expanded', 'true')

  const homeLink = drawer.getByRole('link', { name: 'Beranda', exact: true })
  await homeLink.hover()

  await expect(homeLink).toHaveCSS('text-decoration-line', 'none')
  await expect(drawer.getByRole('link', { name: 'Bantuan', exact: true })).toBeVisible()

  const categories = drawer.locator('summary', { hasText: 'Semua produk' })
  await categories.click()

  await expect(drawer.getByRole('link', { name: 'Lihat semua produk' })).toBeVisible()
  const bags = drawer.getByRole('link', { name: 'Tas', exact: true })
  await bags.hover()
  await expect(bags).toHaveCSS('text-decoration-line', 'none')

  await categories.click()
  await drawer.getByRole('button', { name: 'Close menu' }).press('Escape')

  await expect(drawer).toBeHidden()
  await expect(openMenu).toHaveAttribute('aria-expanded', 'false')

  const hero = view
    .locator('section', {
      has: view.getByRole('heading', { name: 'Barang sehari-hari, pilihan lokal.' }),
    })
    .last()

  await expect(hero.getByRole('img', { name: /Headphone Rona, Saku Sling Pack/ })).toBeVisible()
  await expect(hero.getByRole('link', { name: 'Jelajahi produk' })).toBeVisible()
  expect((await hero.boundingBox()).height).toBeLessThan(210)

  const firstProduct = view.getByRole('heading', { name: 'Rona Wireless Headphones' }).first()

  await expect(firstProduct).toHaveCSS('white-space', 'normal')
  await expect(firstProduct).toHaveCSS('-webkit-line-clamp', '2')
  await expect(firstProduct).toHaveCSS('text-overflow', 'ellipsis')
  await expect(firstProduct).toHaveCSS('overflow-x', 'hidden')

  const productAboveFold = await firstProduct.evaluate(
    (title) =>
      title.getBoundingClientRect().bottom <= title.ownerDocument.documentElement.clientHeight,
  )

  expect(productAboveFold).toBe(true)

  const promo = pasarPromo(view)

  const photo = await promo.getByRole('img', { name: 'Rona Wireless Headphones' }).boundingBox()
  const title = await firstProduct.boundingBox()

  expect(photo.width).toBeGreaterThanOrEqual(100)
  expect(photo.width).toBeLessThanOrEqual(108)
  expect(title.x).toBeGreaterThanOrEqual(photo.x + photo.width)

  const card = promo.locator(':is(.layout-product, .product-card-layout)', {
    has: view.getByRole('heading', { name: 'Rona Wireless Headphones' }),
  })

  const badge = await card.getByText('Pilihan audio', { exact: true }).boundingBox()
  expect(badge.y - photo.y).toBeGreaterThanOrEqual(2)
  expect(badge.x).toBeGreaterThan(photo.x)
  expect(badge.x + badge.width).toBeLessThanOrEqual(photo.x + photo.width)
  expect(badge.y + badge.height).toBeLessThanOrEqual(photo.y + photo.height)

  const price = await card.getByText('$39.00', { exact: true }).boundingBox()
  const maker = await card.getByText('Suara Rona', { exact: true }).boundingBox()
  const category = await card.getByText('Audio', { exact: true }).boundingBox()

  expect(price.y - (title.y + title.height)).toBeLessThan(8)
  expect(maker.y - (price.y + price.height)).toBeLessThan(8)
  expect(category.y - (maker.y + maker.height)).toBeLessThan(8)
  const nextProduct = promo.getByRole('heading', { name: 'Saku Sling Pack' })
  const viewport = promo.locator('.carousel-viewport, [data-carousel-strip]')
  const status = promo.locator('[data-carousel-count]')
  await expect(promo.locator('.carousel-navigation')).toBeHidden()
  await expect(status).toHaveAttribute('aria-live', 'polite')
  await viewport.press('ArrowRight')
  await expect(nextProduct).toBeInViewport({ ratio: 0.9 })
  await expect(status).toHaveText(/^\s*Slide 2 of \d+\s*$/)
  await viewport.press('ArrowLeft')
  await expect(firstProduct).toBeInViewport({ ratio: 0.9 })

  const expectStart = () =>
    expect.poll(() => viewport.evaluate((strip) => strip.scrollLeft)).toBeLessThan(4)
  await viewport.scrollIntoViewIfNeeded()
  await expectStart()
  const track = await viewport.boundingBox()
  const currentPhoto = await promo
    .getByRole('img', { name: 'Rona Wireless Headphones' })
    .boundingBox()
  const swipeArea = { ...track, y: currentPhoto.y, height: currentPhoto.height }

  if (view === page) {
    const initialUrl = page.url()
    await dragPromo(page, swipeArea, -1)
    await expect(nextProduct).toBeInViewport({ ratio: 0.9 })
    await dragPromo(page, swipeArea, 1)
    await expect(firstProduct).toBeInViewport({ ratio: 0.9 })
    await expectStart()
    expect(page.url()).toBe(initialUrl)
  }

  const input = await page.context().newCDPSession(page)
  try {
    if (view !== page) {
      const x = track.x + track.width * 0.25
      const y = swipeArea.y + swipeArea.height / 2
      await page.mouse.move(x, y)
      await page.mouse.wheel(track.width, 0)

      await expect(nextProduct).toBeInViewport({ ratio: 0.9 })

      await input.send('Input.dispatchMouseEvent', {
        type: 'mousePressed',
        x,
        y,
        button: 'left',
        buttons: 1,
        clickCount: 1,
      })
      const end = x + track.width * 0.5
      await input.send('Input.dispatchMouseEvent', {
        type: 'mouseMoved',
        x: end,
        y,
        button: 'left',
        buttons: 1,
      })
      await input.send('Input.dispatchMouseEvent', {
        type: 'mouseReleased',
        x: end,
        y,
        button: 'left',
        clickCount: 1,
      })

      await expect(firstProduct).toBeInViewport({ ratio: 0.9 })
      await expectStart()
    }

    await input.send('Emulation.setTouchEmulationEnabled', { enabled: true })
    await swipePromo(input, page, swipeArea, -1)

    await expect(nextProduct).toBeInViewport({ ratio: 0.9 })

    await swipePromo(input, page, swipeArea, 1)

    await expect(firstProduct).toBeInViewport({ ratio: 0.9 })
  } finally {
    await input.send('Emulation.setTouchEmulationEnabled', { enabled: false })
    await input.detach()
  }
}

async function dragPromo(page, area, direction) {
  const middle = area.x + area.width / 2
  const offset = (area.width * 0.68 * direction) / 2
  const y = area.y + area.height / 2
  await page.mouse.move(middle - offset, y)
  await page.mouse.down()
  await page.mouse.move(middle + offset, y, { steps: 10 })
  await page.mouse.up()
}

async function swipePromo(touch, page, area, direction) {
  const y = area.y + area.height / 2
  const center = area.x + area.width / 2
  const distance = area.width * 0.68
  await touch.send('Input.dispatchTouchEvent', {
    type: 'touchStart',
    touchPoints: [{ x: center - (direction * distance) / 2, y }],
  })

  for (let step = 1; step <= 8; step++) {
    await touch.send('Input.dispatchTouchEvent', {
      type: 'touchMove',
      touchPoints: [{ x: center + direction * distance * (step / 8 - 1 / 2), y }],
    })
    await page.evaluate(() => new Promise(globalThis.requestAnimationFrame))
  }

  await touch.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
}

async function expectCategorySectionAboveProducts(view) {
  const strip = view.locator(
    ':is([data-anchor="pasar-home-categories"], [data-section-anchor="pasar-home-categories"])',
  )

  const links = strip
    .locator(
      ':is([data-anchor="pasar-home-category-links"], [data-section-anchor="pasar-home-category-links"])',
    )
    .getByRole('link')

  await expect(links).toHaveText(['Audio', 'Tas', 'Minum', 'Kecantikan', 'Keramik', 'Elektronik'])

  const shortPill = await links.filter({ hasText: /^Tas$/ }).boundingBox()
  const longPill = await links.filter({ hasText: /^Elektronik$/ }).boundingBox()

  expect(shortPill.width).toBeLessThan(longPill.width)
  expect(shortPill.y).toBe(longPill.y)

  const allCategories = await strip.getByRole('link', { name: 'Semua kategori' }).boundingBox()
  const category = await strip.getByRole('heading', { name: 'Kategori', exact: true }).boundingBox()
  const title = await view.getByRole('heading', { name: 'Promo kilat', exact: true }).boundingBox()

  expect(allCategories).not.toBeNull()
  expect(category).not.toBeNull()
  expect(title).not.toBeNull()

  const pillCenter = shortPill.y + shortPill.height / 2

  expect(category.y).toBeLessThan(pillCenter)
  expect(category.y + category.height).toBeGreaterThan(pillCenter)
  expect(allCategories.y).toBeLessThan(pillCenter)
  expect(allCategories.y + allCategories.height).toBeGreaterThan(pillCenter)
  expect(category.y + category.height).toBeLessThanOrEqual(title.y)

  const recommendations = view.locator(':is(.layout-catalog, .catalog-grid)', {
    has: view.getByRole('heading', { name: 'Pilihan untukmu', exact: true }),
  })

  const card = recommendations.locator('article', {
    has: view.getByRole('heading', { name: 'Pagi Tumbler 500 ml', exact: true }),
  })

  await expect(card).toHaveCSS('border-top-style', 'solid')
  await expect(card).toHaveCSS('border-top-width', '1px')
  await expect(card).toHaveCSS('background-color', 'rgb(255, 255, 255)')
}

test('HTML and Vue exports can toggle a container skeleton at runtime', async ({
  page,
  context,
}, testInfo) => {
  const project = createProject({
    version: 1,
    nodes: [
      {
        ...layer('card', 'container', 'Card title', { skeleton: true, layout: 'disclosure' }),
        children: [layer('body', 'text', 'Card content')],
      },
    ],
  })

  const empty = {
    ...layer('empty-root', 'container', '', { skeleton: true, padding: 0 }),
    style: { base: { height: 144 } },
    children: [],
  }
  project.reusableComponents.push({ id: 'empty-component', name: 'Empty card', root: empty })
  project.pages[0].nodes.push({
    ...empty,
    id: 'empty-instance',
    reusableComponentId: 'empty-component',
  })

  await page.goto('/')
  await importProject(page, project)
  const html = await downloadWebExport(page, /HTML website/)
  const vue = await downloadWebExport(page, /Vue source/)
  const decode = (file) => new TextDecoder().decode(file)

  const harness = (path) => `
    import { setSkeletonLoading } from '${path}'
    window.addEventListener('demo-loading', (event) => {
      for (const container of document.querySelectorAll('[data-skeleton]')) {
        if (container instanceof HTMLElement) setSkeletonLoading(container, event.detail)
      }
    })
  `
  html['index.html'] = decode(html['index.html']).replace(
    '</body>',
    `<script type="module">${harness('./assets/skeleton-loading.js')}</script></body>`,
  )
  vue['src/main.ts'] = decode(vue['src/main.ts']) + harness('./runtime/skeleton-loading.ts')
  const customCss = ':root { --project-custom-style: active; }'
  html['assets/custom.css'] = customCss
  vue['src/styles/custom.css'] = customCss
  const vueSite = await buildVueAssets(vue, testInfo.outputPath('vue-skeleton'))

  for (const site of [html, vueSite]) {
    const viewer = await context.newPage()

    try {
      await openExport(viewer, page.url(), site)

      await expect(viewer.locator('html')).toHaveCSS('--project-custom-style', 'active')

      const container = viewer.locator('[data-skeleton]').first()
      const empty = viewer.locator('[data-skeleton]').last()

      await expect(viewer.getByText('Card title', { exact: true })).toBeVisible()

      const normalBox = await container.boundingBox()
      const emptyBox = await empty.boundingBox()

      expect(emptyBox.height).toBe(144)

      const change = (detail) =>
        viewer.evaluate(
          (loading) =>
            globalThis.dispatchEvent(new CustomEvent('demo-loading', { detail: loading })),
          detail,
        )
      await change(true)

      await expect(container).toHaveAttribute('aria-busy', 'true')
      await expect(container.locator('[data-skeleton-shape]')).toHaveCount(1)
      await expect(container.locator('details')).toHaveAttribute('inert', '')
      await expect(container.locator('[data-skeleton-overlay]')).toBeVisible()
      expect(await container.boundingBox()).toEqual(normalBox)
      await expect(empty.locator('[data-skeleton-overlay]')).toBeVisible()
      expect(await empty.boundingBox()).toEqual(emptyBox)

      await change(false)

      await expect(viewer.getByText('Card title', { exact: true })).toBeVisible()

      await viewer.getByText('Card title', { exact: true }).click()

      await expect(viewer.getByText('Card content', { exact: true })).toBeVisible()
    } finally {
      await viewer.close()
    }
  }
})

const chartKinds = [
  { kind: 'line', title: 'Line chart', seriesColor: 'stroke' },
  { kind: 'bar', title: 'Bar chart', seriesColor: 'fill' },
  { kind: 'donut', title: 'Donut chart', seriesColor: 'fill' },
]

test('preview and both web exports render series with the smaller chart library', async ({
  page,
  context,
}, testInfo) => {
  const project = createProject({
    version: 1,
    nodes: chartKinds.map(({ kind, title }) =>
      layer(kind, 'chart', title, {
        bareData: true,
        chartKind: kind,
        dataRows: 'Email | 7\nDirect | 9',
      }),
    ),
  })
  await page.goto('/')
  await importProject(page, project)
  await page.getByRole('button', { name: 'Editor preview', exact: true }).click()
  const preview = page.frameLocator('iframe[title="Page preview"]')

  for (const { title, seriesColor } of chartKinds) {
    const figure = preview.getByRole('figure', { name: title })

    await expect(figure.locator(`svg path[${seriesColor}="#246346"]`).first()).toBeAttached()
  }

  await page.getByRole('button', { name: 'Back to editor' }).click()

  const html = await downloadWebExport(page, /HTML website/)
  const vue = await downloadWebExport(page, /Vue source/)
  const library = html['assets/echarts.js']

  expect(library.byteLength).toBeLessThan(600_000)
  expect(vue['public/assets/echarts.js']).toEqual(library)
  expect(Object.keys(html)).toContain('licenses/echarts-LICENSE.txt')
  expect(Object.keys(html)).toContain('licenses/echarts-NOTICE.txt')

  const vueSite = await buildVueAssets(vue, testInfo.outputPath('vue-charts-export'))
  const viewer = await context.newPage()

  for (const site of [html, vueSite]) {
    await openExport(viewer, page.url(), site)

    for (const { title, seriesColor } of chartKinds) {
      const plot = viewer.getByRole('img', { name: title, exact: true })

      await expect(plot.locator(`svg path[${seriesColor}="#246346"]`).first()).toBeAttached()
    }

    await viewer.unrouteAll()
  }
})

test('both web exports keep dashboard search and chart data in sync across report changes', async ({
  page,
  context,
}, testInfo) => {
  let id = 0
  const dashboard = createBlock('storeDashboard', () => `report-${++id}`)
  dashboard.props.dashboardRows = [
    '2026-05-01 | Email | 80 | 4',
    '2026-05-30 | Organic search | 120 | 6',
    '2026-06-01 | Direct | 200 | 10',
  ].join('\n')

  await page.goto('/')
  await importProject(page, createProject({ version: 1, nodes: [dashboard] }))
  const html = await downloadWebExport(page, /HTML website/)
  const vue = await downloadWebExport(page, /Vue source/)
  const vueSite = await buildVueAssets(vue, testInfo.outputPath('vue-dashboard-export'))
  const viewer = await context.newPage()

  await page.getByRole('button', { name: 'Editor preview', exact: true }).click()
  await page.getByRole('button', { name: 'Mobile', exact: true }).click()

  const preview = page.frameLocator('iframe[title="Page preview"]')
  const previewMetric = preview.getByText('400', { exact: true })
  const previewCharts = preview.locator('.analytics-chart-plot')
  const chartHeight = await previewCharts
    .first()
    .evaluate((chart) => chart.getBoundingClientRect().height)
  const metricSize = await previewMetric.evaluate(
    (metric) => metric.ownerDocument.defaultView.getComputedStyle(metric).fontSize,
  )

  for (const site of [html, vueSite]) {
    await viewer.setViewportSize({ width: 1440, height: 900 })
    await openExport(viewer, page.url(), site)

    const report = viewer.locator('[data-dashboard]')
    const collapse = report.getByRole('button', { name: 'Collapse sidebar' })
    await collapse.click()
    const expand = report.getByRole('button', { name: 'Expand sidebar' })

    await expect(expand).toHaveAttribute('aria-expanded', 'false')

    await expand.click()
    const search = report.getByRole('searchbox', { name: 'Search channels' })
    const channels = report.locator('[data-dashboard-table]')
    const channelNames = channels.locator('tbody tr:visible > td:first-child')
    const trend = report.getByRole('img', { name: 'Performance over time' })
    const trendValues = report.locator('[data-chart-source="trend"] + details dd')

    await expect(channelNames).toHaveText(['Direct', 'Organic search', 'Email'])
    await expect(trend.locator('svg')).toBeAttached()
    await expect(trendValues).toHaveText(['80', '120', '200'])

    await report.getByLabel('Date range').selectOption('7')

    await expect(channelNames).toHaveText(['Direct', 'Organic search'])
    await expect(trendValues).toHaveText(['120', '200'])

    await search.fill('  DIRECT ')

    await expect(channelNames).toHaveText(['Direct'])

    const orders = report.getByRole('button', { name: 'Orders', exact: true })
    await orders.click()

    await expect(orders).toHaveAttribute('aria-pressed', 'true')
    await expect(report.getByRole('navigation', { name: 'Breadcrumb' })).toContainText('Orders')
    await expect(trendValues).toHaveText(['6', '10'])
    await expect(channelNames).toHaveText(['Direct'])

    await search.fill('')
    const channelColumn = channels.getByRole('columnheader', { name: /^Channel/ })
    await channelColumn.getByRole('button').click()
    await channelColumn.getByRole('button').click()

    await expect(channelColumn).toHaveAttribute('aria-sort', 'descending')
    await expect(channelNames).toHaveText(['Organic search', 'Direct'])

    const drawerToggle = report.locator('[data-drawer-toggle]')
    await viewer.setViewportSize({ width: 980, height: 844 })

    await expect(drawerToggle).toBeHidden()

    await viewer.setViewportSize({ width: 390, height: 844 })
    await expect(
      report.getByText('Fieldwork Market', { exact: true }).filter({ visible: true }),
    ).toBeVisible()
    await expect(report.getByLabel('Date range').locator('xpath=..').locator('svg')).toBeVisible()
    await expect(report.getByText('320', { exact: true })).toHaveCSS('font-size', metricSize)
    await expect
      .poll(async () => (await report.locator('.chart').first().boundingBox())?.height)
      .toBe(chartHeight)
    await expect(report.locator('[data-reporting-period]').first()).toContainText('2026')
    await drawerToggle.click()

    await expect(drawerToggle).toHaveAttribute('aria-expanded', 'true')

    await viewer.keyboard.press('Escape')

    await expect(drawerToggle).toHaveAttribute('aria-expanded', 'false')

    await drawerToggle.click()
    await report.getByRole('button', { name: 'Overview', exact: true }).click()

    await expect(drawerToggle).toHaveAttribute('aria-expanded', 'false')
    await expect(drawerToggle).toBeFocused()
    await expect(report.getByRole('navigation', { name: 'Breadcrumb' })).toContainText('Overview')

    await viewer.unrouteAll()
  }
})
