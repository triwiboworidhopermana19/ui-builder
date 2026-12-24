import { readFile } from 'node:fs/promises'
import { expect, test } from '../helpers/browser-coverage.mjs'
import { downloadWebExport, importJson } from '../helpers/project-files.mjs'
import { buildVueAssets, openExport } from '../helpers/web-export.mjs'

const mobileViewport = { width: 390, height: 844 }

function leftEdge(locator) {
  return locator.evaluate((element) => element.getBoundingClientRect().left)
}

test('Website preview matches the HTML and Vue header on mobile and opens the bag', async ({
  page,
  context,
}, testInfo) => {
  const project = await readFile(
    new URL('../../public/examples/dovetail-house.json', import.meta.url),
  )

  await page.goto('/')
  await importJson(page, project, 'dovetail-house.json')
  await page.getByRole('button', { name: 'Mobile', exact: true }).click()

  const htmlFiles = await downloadWebExport(page, /HTML website/)
  const vueFiles = await downloadWebExport(page, /Vue source/)
  const builtVueFiles = await buildVueAssets(vueFiles, testInfo.outputPath('vue-export'))

  await page.getByRole('button', { name: 'Preview', exact: true }).click()

  const preview = page.frameLocator('iframe[title="Website preview"]')
  const home = preview.locator('main[data-export-page="home"]')
  const header = home.locator('header.layout-storeHeader')
  const bag = header.getByRole('link', { name: /^Bag/ })

  await expect(home).toHaveCSS('display', 'grid')
  await expect(bag).toHaveAttribute('data-storefront-bag', '')

  // Only the editor parent should be able to request a project render.
  await home.evaluate((element) => {
    const browser = element.ownerDocument.defaultView

    return new Promise((resolve) => {
      browser.addEventListener('message', () => resolve(), { once: true })
      browser.postMessage(
        { type: 'ui-builder:website-preview', project: '', pageId: 'home', styles: '' },
        browser.location.origin,
      )
    })
  })

  await expect(preview.getByRole('alert')).toHaveCount(0)

  const headerText = await header.innerText()
  const bagLeft = await leftEdge(bag)

  for (const files of [htmlFiles, builtVueFiles]) {
    const viewer = await context.newPage()

    try {
      await viewer.setViewportSize(mobileViewport)
      await openExport(viewer, page.url(), files)

      const exportedHeader = viewer.locator('header.layout-storeHeader')
      const exportedBag = exportedHeader.getByRole('link', { name: /^Bag/ })

      await expect(exportedHeader).toHaveText(headerText, { useInnerText: true })
      expect(await leftEdge(exportedBag)).toBeCloseTo(bagLeft, 0)
    } finally {
      await viewer.close()
    }
  }

  await bag.click()

  await expect(preview.getByRole('heading', { name: 'Your shopping bag' })).toBeVisible()

  await page.getByRole('button', { name: 'Back to editor', exact: true }).click()

  await expect(page.getByRole('button', { name: 'Editor preview', exact: true })).toBeVisible()
})
