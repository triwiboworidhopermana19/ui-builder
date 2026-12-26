import { expect, test } from '../helpers/browser-coverage.mjs'
import { readFile } from 'node:fs/promises'
import { downloadProjectJson, importJson } from '../helpers/project-files.mjs'

for (const [device, navigationAlignment] of [
  ['Desktop', /\bend$/],
  ['Mobile', 'space-between'],
]) {
  test(`Pasar Sela keeps its themed header and dropdown in the ${device} editor`, async ({
    page,
  }) => {
    const project = await readFile(
      new URL('../../public/examples/pasar-sela.json', import.meta.url),
    )
    await page.goto('/')
    await importJson(page, project)
    await page.getByRole('button', { name: device, exact: true }).click()

    const canvas = page.frameLocator('iframe[title="Page canvas"]')
    const header = canvas.locator('[data-section-anchor="pasar-header"]')

    await expect(header.locator('.store-icon')).toHaveCSS('background-color', 'rgb(21, 87, 201)')
    await expect(header.locator('nav > .canvas-list-wrap > .builder-inline-layout')).toHaveCSS(
      'justify-content',
      navigationAlignment,
    )

    const dropdown = header.locator('nav details')

    await expect(dropdown).not.toHaveAttribute('open', '')

    const headerHeight = await header.evaluate((element) => element.offsetHeight)
    const summary = dropdown.locator('summary')
    await summary.press('Enter')

    await expect(dropdown.getByRole('button', { name: 'Audio', exact: true })).toBeVisible()
    expect(await header.evaluate((element) => element.offsetHeight)).toBe(headerHeight)

    if (device === 'Mobile') {
      const promo = canvas.locator('[data-section-anchor="pasar-home-promo"]')
      await expect(promo.locator('.carousel-navigation')).toBeHidden()
      await expect(promo.locator('[data-carousel-count]')).toHaveText(/^\s*Slide 1 of \d+\s*$/)

      const menuWidth = await dropdown
        .locator(':scope > .canvas-list-wrap')
        .evaluate((element) => element.offsetWidth)

      expect(menuWidth).toBe(await header.locator('nav').evaluate((element) => element.clientWidth))
    }

    await summary.press('Escape')

    await expect(dropdown).not.toHaveAttribute('open', '')

    await page.getByRole('button', { name: 'Layers', exact: true }).click()
    await page.getByRole('searchbox', { name: 'Search layers' }).fill('Button Audio')
    await page
      .locator('[data-layer-row="sela-nav-category-0"]')
      .getByRole('button', { name: /^Audio/ })
      .click()

    await expect(dropdown.getByRole('button', { name: 'Audio', exact: true })).toBeVisible()
  })
}

test('Pasar Sela defaults to inline navigation and supports an optional drawer', async ({
  page,
}) => {
  const project = await readFile(new URL('../../public/examples/pasar-sela.json', import.meta.url))
  await page.goto('/')
  await importJson(page, project)
  await page.getByRole('button', { name: 'Mobile', exact: true }).click()
  const canvas = page.frameLocator('iframe[title="Page canvas"]')
  await canvas.locator('[data-node-id="sela-navigation"] .select-action').first().press('Enter')

  const inspector = page.getByRole('region', { name: 'Properties', exact: true })
  await inspector.getByRole('button', { name: 'Design', exact: true }).click()
  await inspector.getByText('Container settings', { exact: true }).click()
  const mode = inspector.getByRole('combobox', { name: 'Mobile navigation' })

  await expect(mode).toHaveValue('inline')

  const preview = page.frameLocator('iframe[title="Page preview"]')
  await page.getByRole('button', { name: 'Editor preview', exact: true }).click()

  await expect(preview.getByRole('link', { name: 'Beranda', exact: true })).toBeVisible()
  await expect(preview.getByRole('button', { name: 'Open menu' })).toBeHidden()

  await preview.locator('summary', { hasText: 'Semua produk' }).click()
  const bags = preview.getByRole('navigation').getByRole('link', { name: 'Tas', exact: true })
  await expect(bags).toHaveCSS('text-decoration-line', 'none')
  await bags.hover()
  await expect(bags).toHaveCSS('text-decoration-line', 'none')

  await page.getByRole('button', { name: 'Back to editor' }).click()
  await canvas.locator('[data-node-id="sela-navigation"] .select-action').first().press('Enter')
  await inspector.getByRole('button', { name: 'Design', exact: true }).click()
  if (!(await mode.isVisible())) {
    await inspector.getByText('Container settings', { exact: true }).click()
  }

  await mode.selectOption('drawer')
  await page.getByRole('button', { name: 'Editor preview', exact: true }).click()

  await expect(preview.getByRole('button', { name: 'Open menu' })).toBeVisible()
  await expect(preview.getByRole('link', { name: 'Beranda', exact: true })).toBeHidden()
})

test('mobile Preview picks a layer and opens its mobile Design settings', async ({ page }) => {
  const project = await readFile(new URL('../../public/examples/pasar-sela.json', import.meta.url))
  await page.goto('/')
  await importJson(page, project)
  await page.getByRole('button', { name: 'Editor preview', exact: true }).click()

  const picker = page.getByRole('button', { name: 'Edit element' })
  await page.getByRole('button', { name: 'Desktop', exact: true }).click()

  await expect(picker).toBeHidden()

  await page.getByRole('button', { name: 'Mobile', exact: true }).click()

  await expect(picker).toBeVisible({ timeout: 1500 })

  const preview = page.frameLocator('iframe[title="Page preview"]')
  const inspector = page.getByRole('region', { name: 'Properties', exact: true })

  await picker.click()
  await preview.getByRole('link', { name: 'Bantuan', exact: true }).press('Escape')

  await expect(picker).toHaveAttribute('aria-pressed', 'false')

  await picker.click()
  await preview.getByRole('link', { name: 'Bantuan', exact: true }).press('Enter')

  await expect(page.getByRole('combobox', { name: 'Page', exact: true })).toHaveValue('home')
  await expect(
    page.locator('[data-layer-row="sela-nav-help"] > button[aria-pressed="true"]'),
  ).toBeVisible()
  await expect(inspector.getByRole('button', { name: 'Design' })).toHaveAttribute(
    'aria-pressed',
    'true',
  )
  await expect(inspector.getByRole('combobox', { name: 'Apply styles to' })).toHaveValue('mobile')

  await page.getByRole('button', { name: 'Return to preview', exact: true }).click()

  await expect(picker).toHaveAttribute('aria-pressed', 'false')

  await picker.click()
  const title = preview
    .getByRole('heading', { name: 'Rona Wireless Headphones', exact: true })
    .first()
  await title.click()
  await page.getByRole('button', { name: 'Edit all linked cards', exact: true }).click()

  await expect(page.getByRole('region', { name: 'Main component' })).toContainText(
    'Apply changes to update all linked copies.',
  )
  await expect(
    page.locator('[data-layer-row="sela-product-card-root-name"] > button[aria-pressed="true"]'),
  ).toBeVisible()
  await expect(page.getByRole('button', { name: 'Mobile', exact: true })).toHaveAttribute(
    'aria-pressed',
    'true',
  )
  await expect(inspector.getByRole('combobox', { name: 'Apply styles to' })).toHaveValue('mobile')

  await inspector.getByLabel('Text wrapping').selectOption('wrap')
  await page.getByRole('button', { name: 'Apply changes' }).click()
  await page.getByRole('button', { name: 'Editor preview', exact: true }).click()

  await expect(title).toHaveCSS('white-space', 'normal')

  await preview.getByRole('link', { name: 'Semua kategori' }).click()

  await expect(title).toHaveCSS('white-space', 'normal')
})

test('returning after a page edit restores the mobile preview and scroll position', async ({
  page,
}) => {
  const project = await readFile(new URL('../../public/examples/pasar-sela.json', import.meta.url))
  await page.goto('/')
  await importJson(page, project)
  await page.getByRole('button', { name: 'Mobile', exact: true }).click()
  await page.getByRole('button', { name: 'Editor preview', exact: true }).click()
  const preview = page.frameLocator('iframe[title="Page preview"]')
  const heading = preview.getByRole('heading', { name: 'Pilihan untukmu', exact: true })
  const picker = page.getByRole('button', { name: 'Edit element' })
  await picker.click()
  await heading.evaluate((node) => node.scrollIntoView({ block: 'center', behavior: 'instant' }))
  const scroll = () => heading.evaluate((node) => node.ownerDocument.defaultView.scrollY)
  const previousScroll = await scroll()

  expect(previousScroll).toBeGreaterThan(0)

  await heading.click()
  const size = page
    .getByRole('region', { name: 'Properties' })
    .getByRole('spinbutton', { name: 'Font size' })
  await size.fill('19')
  await size.press('Tab')
  await page.getByRole('button', { name: 'Desktop', exact: true }).click()
  const returnToPreview = page.getByRole('button', { name: 'Return to preview', exact: true })

  await expect(returnToPreview).toBeVisible({ timeout: 1500 })

  await returnToPreview.click()

  await expect(page).toHaveURL(/previewPage=home/)
  await expect(page.getByRole('button', { name: 'Mobile', exact: true })).toHaveAttribute(
    'aria-pressed',
    'true',
  )
  await expect(heading).toHaveCSS('font-size', '19px')
  await expect.poll(scroll).toBe(previousScroll)

  await picker.click()
  await heading.click()
  await page.getByRole('combobox', { name: 'Page', exact: true }).selectOption('shop')

  await expect(returnToPreview).toBeHidden()
  await expect(page.getByRole('button', { name: 'Editor preview', exact: true })).toBeVisible()
})

test('applying a shared edit returns to the same mobile preview and scroll position', async ({
  page,
}) => {
  const project = await readFile(new URL('../../public/examples/pasar-sela.json', import.meta.url))
  await page.goto('/')
  await importJson(page, project)
  await page.getByRole('button', { name: 'Mobile', exact: true }).click()
  await page.getByRole('button', { name: 'Editor preview', exact: true }).click()
  const preview = page.frameLocator('iframe[title="Page preview"]')
  await preview.getByRole('link', { name: 'Semua kategori' }).click()

  await expect(page).toHaveURL(/previewPage=shop/)

  const shopUrl = page.url()

  await page.getByRole('button', { name: 'Edit element' }).click()
  const title = preview.getByRole('heading', { name: 'Pagi Mug Matcha', exact: true })
  await title.scrollIntoViewIfNeeded()
  const scroll = () => title.evaluate((node) => node.ownerDocument.defaultView.scrollY)
  const previousScroll = await scroll()

  expect(previousScroll).toBeGreaterThan(0)

  await title.click()
  await page.getByRole('button', { name: 'Edit all linked cards', exact: true }).click()

  await page
    .getByRole('region', { name: 'Properties' })
    .getByLabel('Text wrapping')
    .selectOption('wrap')
  await page.getByRole('button', { name: 'Desktop', exact: true }).click()
  const applyAndReturn = page.getByRole('button', { name: 'Apply & return to preview' })

  await expect(applyAndReturn).toBeVisible({ timeout: 1500 })

  await applyAndReturn.click()

  await expect(page).toHaveURL(shopUrl)
  await expect(page.getByRole('button', { name: 'Mobile', exact: true })).toHaveAttribute(
    'aria-pressed',
    'true',
  )
  await expect(title).toHaveCSS('white-space', 'normal')
  await expect.poll(scroll).toBe(previousScroll)

  const audio = preview.getByRole('button', { name: 'Audio', exact: true })
  await audio.click()

  await expect(title).toBeHidden()

  await page.getByRole('button', { name: 'Edit element' }).click()
  await preview.getByRole('heading', { name: 'Rona Wireless Headphones', exact: true }).click()
  await page.getByRole('button', { name: 'Edit all linked cards', exact: true }).click()
  await applyAndReturn.click()

  await expect(audio).toHaveAttribute('aria-pressed', 'true')
  await expect(title).toBeHidden()

  await page.goBack()

  await expect(page).toHaveURL(/previewPage=home/)
  await expect(
    preview.getByRole('heading', { name: 'Rona Wireless Headphones', exact: true }).first(),
  ).toHaveCSS('white-space', 'normal')
})

test('choosing a card edit scope keeps local overrides when shared styles change', async ({
  page,
}) => {
  const project = await readFile(new URL('../../public/examples/pasar-sela.json', import.meta.url))
  await page.goto('/')
  await importJson(page, project)
  await page.getByRole('button', { name: 'Mobile', exact: true }).click()
  await page.getByRole('button', { name: 'Editor preview', exact: true }).click()
  const preview = page.frameLocator('iframe[title="Page preview"]')
  await preview.getByRole('link', { name: 'Semua kategori' }).click()
  const headphones = preview.getByRole('heading', { name: 'Rona Wireless Headphones', exact: true })
  const bag = preview.getByRole('heading', { name: 'Saku Sling Pack', exact: true })

  const originalBagSize = await bag.evaluate(
    (heading) => heading.ownerDocument.defaultView.getComputedStyle(heading).fontSize,
  )

  const picker = page.getByRole('button', { name: 'Edit element' })
  const scope = page.getByRole('dialog', { name: 'Edit product card' })
  await picker.click()
  await headphones.click()

  await expect(scope).toBeVisible({ timeout: 1500 })
  await expect(scope).toContainText('Rona Wireless Headphones')
  await expect(scope).toContainText('39 linked cards')
  await expect(
    scope.getByRole('group', { name: 'Usage for Pasar Sela product card' }),
  ).toContainText('Semua produk')

  await page.keyboard.press('Escape')

  await expect(scope).toBeHidden()
  await expect(picker).toHaveAttribute('aria-pressed', 'true')

  await headphones.click()
  await scope.getByRole('button', { name: 'Edit this card', exact: true }).click()
  const inspector = page.getByRole('region', { name: 'Properties' })

  await expect(inspector).toContainText('Design changes here apply to this card.')
  await expect(page.getByRole('region', { name: 'Main component' })).toBeHidden()

  const size = inspector.getByRole('spinbutton', { name: 'Font size' })
  await size.fill('16')
  await size.press('Tab')
  await page.getByRole('button', { name: 'Return to preview', exact: true }).click()

  await expect(headphones).toHaveCSS('font-size', '16px')
  await expect(bag).toHaveCSS('font-size', originalBagSize)

  await picker.click()
  await bag.click()
  await scope.getByRole('button', { name: 'Edit all linked cards', exact: true }).click()

  await expect(page.getByRole('region', { name: 'Main component' })).toBeVisible()

  await size.fill('19')
  await size.press('Tab')
  await page.getByRole('button', { name: 'Apply & return to preview' }).click()

  await expect(headphones).toHaveCSS('font-size', '16px')
  await expect(bag).toHaveCSS('font-size', '19px')

  await picker.click()
  await bag.click()
  await scope.getByRole('button', { name: 'Open Pasar Sela on canvas', exact: true }).click()

  await expect(scope).toBeHidden()
  await expect(page.getByRole('combobox', { name: 'Page', exact: true })).toHaveValue('home')
  await expect(page.getByRole('heading', { name: 'Canvas', exact: true })).toBeFocused()
})

test('Pasar Sela shares product card structure and keeps each instance’s catalog product', async ({
  page,
}) => {
  const project = await readFile(new URL('../../public/examples/pasar-sela.json', import.meta.url))
  await page.goto('/')
  await importJson(page, project)

  const layers = page.getByRole('region', { name: 'Layers', exact: true })

  await expect(layers).toBeVisible()

  const cardLayer = layers.locator('[data-layer-row="sela-featured-headphones"]')

  await expect(cardLayer).toHaveCount(0)

  const reuseTab = page.getByRole('button', { name: 'Reuse', exact: true })

  await expect(reuseTab).toBeVisible()

  await reuseTab.click()
  const reuse = page.getByRole('region', { name: 'Reuse', exact: true })
  const sections = reuse.getByRole('region', { name: 'Page sections' })
  const components = reuse.getByRole('region', { name: 'Components', exact: true })
  const header = sections.getByRole('button', { name: 'Select Header Pasar Sela' })
  const shortcut = components.getByRole('button', { name: 'Add Pasar Sela shortcut tile' })

  await expect(header).toBeVisible()
  await expect(shortcut).toBeVisible()

  const search = reuse.getByRole('searchbox', { name: 'Search saved sections and components' })
  await search.fill('shortcut')

  await expect(header).toBeHidden()
  await expect(shortcut).toBeVisible()

  await search.press('Escape')

  await expect(header).toBeVisible()

  await header.press('Enter')

  await expect(layers).toBeVisible()

  const canvas = page.frameLocator('iframe[title="Page canvas"]')
  const featured = canvas.locator('[data-node-id="sela-featured-headphones"]')
  const listings = canvas.locator('[data-layout="product"][data-reusable-instance]')

  await expect(listings).toHaveCount(21)

  await featured.locator(':scope > .canvas-node-toolbar .select-action').press('Enter')

  await expect(
    cardLayer.getByRole('button', { name: /^Rona Wireless Headphones/ }),
  ).toHaveAttribute('aria-pressed', 'true')

  const product = page.getByRole('combobox', { name: 'Catalog product' })
  await product.selectOption('sela-tumbler')

  await expect(featured.getByRole('heading', { name: 'Pagi Tumbler 500 ml' })).toBeVisible()
  await expect(
    canvas.locator('[data-node-id="sela-home-catalog-headphones"]').getByRole('heading', {
      name: 'Rona Wireless Headphones',
    }),
  ).toBeAttached()

  await reuseTab.click()
  await components
    .getByRole('button', { name: 'Edit main component for Pasar Sela product card' })
    .click()
  await page.getByRole('button', { name: 'Library', exact: true }).click()
  await page.getByRole('button', { name: 'Elements', exact: true }).click()
  await page.getByRole('button', { name: 'Add Text', exact: true }).click()
  await page.getByRole('button', { name: 'Apply changes' }).click()

  await expect(listings.locator('[data-component="text"]')).toHaveCount(63)

  const download = await downloadProjectJson(page)
  await importJson(page, await readFile(await download.path()))

  await expect(listings).toHaveCount(21)
  await expect(featured.getByRole('heading', { name: 'Pagi Tumbler 500 ml' })).toBeVisible()
})

test('Bantuan includes an editable contact form with a local submission demo', async ({ page }) => {
  const project = await readFile(new URL('../../public/examples/pasar-sela.json', import.meta.url))
  await page.goto('/')
  await importJson(page, project)
  await page.getByRole('combobox', { name: 'Page', exact: true }).selectOption('about')

  const canvas = page.frameLocator('iframe[title="Page canvas"]')
  const preview = page.frameLocator('iframe[title="Page preview"]')

  await expect(canvas.getByPlaceholder('Cari headphone, sneakers, atau tumbler')).toBeHidden()
  await expect(canvas.getByRole('form', { name: 'Hubungi kami' }).getByLabel('Nama')).toBeDisabled()

  await page.getByRole('button', { name: 'Editor preview', exact: true }).click()
  const search = preview.getByPlaceholder('Cari headphone, sneakers, atau tumbler')
  await expect(search).toBeHidden()
  await page.getByRole('button', { name: 'Mobile', exact: true }).click()
  await expect(search).toBeHidden()

  const form = preview.getByRole('form', { name: 'Hubungi kami' })
  await form.getByLabel('Nama').fill('Contoh')
  await form.getByLabel('Email').fill('invalid')
  await form.getByLabel('Pesan').fill('Apakah tersedia pengiriman akhir pekan?')
  await form.getByRole('button', { name: 'Kirim pesan' }).click()

  await expect(form.getByRole('status')).toBeEmpty()

  await form.getByLabel('Email').fill('example@example.test')
  await form.getByLabel('Email').press('Enter')

  await expect(form.getByRole('status')).toHaveText('Formulir berhasil diuji. Pesan tidak dikirim.')
  await expect(form.getByLabel('Pesan')).toHaveValue('')
  await expect(page).toHaveURL(/previewPage=about/)
  await preview.getByRole('link', { name: 'Beranda', exact: true }).click()
  await expect(search).toBeVisible()
})
