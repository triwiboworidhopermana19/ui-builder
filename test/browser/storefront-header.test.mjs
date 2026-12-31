import { expect, test } from '../helpers/browser-coverage.mjs'
import { createProject } from '@ui-builder/project-preset'
import { storefrontHeaderProject } from '../fixtures/storefront-header.mjs'
import { downloadWebExport, importProject } from '../helpers/project-files.mjs'
import { buildVueAssets, openExport } from '../helpers/web-export.mjs'

test('the Library inserts both editable storefront header rows with their own IDs', async ({
  page,
}) => {
  await page.goto('/')
  await importProject(page, createProject({ version: 1, nodes: [] }))
  const library = page.getByRole('region', { name: 'Library', exact: true })
  await library.getByRole('button', { name: 'Blocks', exact: true }).click()
  await library.getByRole('searchbox', { name: 'Search library' }).fill('Storefront header')
  const insert = library.getByRole('button', { name: 'Add Storefront header', exact: true })
  await insert.press('Enter')
  await insert.press('Enter')

  const canvas = page.frameLocator('iframe[title="Page canvas"]')
  const controls = canvas.locator('[data-component="deliveryLocation"]')
  await expect(controls).toHaveCount(2)
  const ids = await controls.evaluateAll((nodes) => nodes.map((node) => node.dataset.nodeId))
  expect(new Set(ids).size).toBe(2)
  await page.getByRole('button', { name: 'Undo', exact: true }).click()
  await expect(canvas.locator('[data-layout="storeHeaderRow"]')).toHaveCount(2)

  await library.getByRole('button', { name: 'Elements', exact: true }).click()
  await library.getByRole('searchbox', { name: 'Search library' }).fill('Delivery location')
  await expect(
    library.getByRole('button', { name: 'Add Delivery location', exact: true }),
  ).toBeVisible()
})

test('opening the category menu leaves neighboring controls in place', async ({ page }) => {
  await page.goto('/')
  await importProject(page, storefrontHeaderProject())

  for (const device of ['Desktop', 'Tablet', 'Mobile']) {
    await page.getByRole('button', { name: device, exact: true }).click()

    for (const [mode, title] of [
      [null, 'Page canvas'],
      ['Editor preview', 'Page preview'],
      ['Preview', 'Website preview'],
    ]) {
      if (mode) {
        await page.getByRole('button', { name: mode, exact: true }).click()
      }

      const frame = page.frameLocator(`iframe[title="${title}"]`)
      const nav = frame.getByRole('navigation', { name: 'Catalog navigation' })
      const trigger = nav.locator('summary').filter({ hasText: 'Categories' })
      const sibling = nav.getByText('Shop ceramics', { exact: true })
      const choice = nav.getByText('Lighting', { exact: true })
      await expect(trigger).toBeVisible()
      await expect(choice).toBeHidden()
      const navHeight = (await nav.boundingBox()).height
      const siblingBounds = await sibling.boundingBox()

      await trigger.press('Enter')
      await expect(choice).toBeVisible()
      expect((await nav.boundingBox()).height).toBeCloseTo(navHeight, 0)
      expect(await sibling.boundingBox()).toEqual(siblingBounds)
      const panel = await choice.boundingBox()
      const control = await trigger.boundingBox()
      const viewport = await frame.locator('html').boundingBox()
      expect(panel.y).toBeGreaterThanOrEqual(control.y + control.height)
      expect(panel.x).toBeGreaterThanOrEqual(viewport.x)
      expect(panel.x + panel.width).toBeLessThanOrEqual(viewport.x + viewport.width)

      if (mode) {
        await expect
          .poll(() =>
            choice.evaluate((element) => {
              const { x, y, width, height } = element.getBoundingClientRect()
              const center = element.ownerDocument.elementFromPoint(x + width / 2, y + height / 2)

              return element.contains(center)
            }),
          )
          .toBe(true)
      }

      await trigger.press('Escape')
      await expect(choice).toBeHidden()
      await expect(trigger).toBeFocused()

      if (mode) {
        await page.getByRole('button', { name: 'Back to editor', exact: true }).click()
      }
    }
  }
})

async function setLocation(view, { city, postcode }) {
  const trigger = view.getByRole('button', { name: /^Delivery location/ })
  await trigger.press('Enter')
  const dialog = view.getByRole('dialog', { name: 'Delivery location' })
  const cityInput = dialog.getByRole('textbox', { name: 'City' })
  await expect(cityInput).toBeFocused()
  await cityInput.fill(city)
  await dialog.getByRole('textbox', { name: 'Postal code' }).fill(postcode)
  await dialog.getByRole('textbox', { name: 'Postal code' }).press('Enter')
  await expect(dialog).toBeHidden()
  await expect(trigger).toBeFocused()
  return trigger
}

async function verifyShopperFlow(view, navigation, storageKey) {
  const nav = view.getByRole('navigation', { name: 'Catalog navigation' })
  const categories = nav.getByText('Categories', { exact: true })
  await categories.press('Enter')
  await expect(nav.getByRole('button', { name: 'Lighting' })).toBeVisible()
  await nav.getByRole('button', { name: 'Lighting' }).press('Enter')
  await expect(view.getByRole('heading', { name: 'Ember Table Lamp' })).toBeVisible()
  await expect(view.getByRole('heading', { name: 'Moss Glaze Mug' })).toBeHidden()
  await expect(nav.getByRole('button', { name: 'Lighting' })).toBeHidden()
  await expect(categories).toBeFocused()
  await nav.getByRole('button', { name: 'All products' }).click()

  const trigger = await setLocation(view, { city: 'Portland', postcode: '97201' })
  await expect(trigger).toContainText('Portland, 97201')
  if (storageKey) {
    const saved = await navigation
      .locator('html')
      .evaluate(
        (root, key) => root.ownerDocument.defaultView.sessionStorage.getItem(key),
        storageKey,
      )
    expect(JSON.parse(saved)).toEqual({ city: 'Portland', postalCode: '97201' })
  }
  await trigger.press('Space')
  const dialog = view.getByRole('dialog', { name: 'Delivery location' })
  await expect(dialog.getByRole('textbox', { name: 'City' })).toHaveValue('Portland')
  await dialog.getByRole('textbox', { name: 'City' }).fill('Uncommitted draft')
  await dialog.getByRole('textbox', { name: 'City' }).press('Escape')
  await expect(trigger).toBeFocused()
  await expect(trigger).toContainText('Portland, 97201')
  await navigation.reload()
  await expect(trigger).toContainText('Portland, 97201')
  await setLocation(view, { city: 'Salem', postcode: '97301' })
  await expect(trigger).toContainText('Salem, 97301')

  const bag = view
    .getByRole('button', { name: /^Bag(?:,|$)/ })
    .or(view.getByRole('link', { name: /^Bag(?:,|$)/ }))
  const checkout = view
    .getByRole('button', { name: 'Go to checkout', exact: true })
    .or(view.getByRole('link', { name: 'Go to checkout', exact: true }))

  await view.getByText('Add to bag', { exact: true }).first().click()
  await bag.click()
  await checkout.click()
  await expect(view.getByRole('textbox', { name: 'City' })).toHaveValue('Salem')
  await expect(view.getByRole('textbox', { name: 'Postal code' })).toHaveValue('97301')

  await navigation.goBack()
  await navigation.goBack()
  await trigger.press('Enter')
  await dialog.getByRole('button', { name: 'Clear location' }).press('Enter')
  await expect(trigger).toHaveText('Delivery location')
  await bag.click()
  await checkout.click()
  await expect(view.getByRole('textbox', { name: 'City' })).toHaveValue('')
  await expect(view.getByRole('textbox', { name: 'Postal code' })).toHaveValue('')
}

test('delivery location works through keyboard and checkout in Builder, HTML, and Vue', async ({
  page,
  context,
}, testInfo) => {
  test.setTimeout(90000)
  await page.goto('/')
  await importProject(page, storefrontHeaderProject())
  await page.getByRole('button', { name: 'Editor preview', exact: true }).click()
  await verifyShopperFlow(
    page.frameLocator('iframe[title="Page preview"]'),
    page,
    'ui-builder:demo-bag:fieldwork:delivery-location',
  )
  await page.getByRole('button', { name: 'Back to editor' }).click()

  const html = await downloadWebExport(page, /HTML website/)
  const vue = await downloadWebExport(page, /Vue source/)
  const vueSite = await buildVueAssets(vue, testInfo.outputPath('vue-storefront'))

  for (const files of [html, vueSite]) {
    const output = await context.newPage()
    await output.setViewportSize({ width: 390, height: 844 })
    await openExport(output, page.url(), files)
    await expect(output.getByRole('navigation', { name: 'Catalog navigation' })).toBeVisible()
    await expect.poll(() => output.locator('html').evaluate((root) => root.scrollWidth)).toBe(390)
    await verifyShopperFlow(output, output)
    await output.close()
  }
})
