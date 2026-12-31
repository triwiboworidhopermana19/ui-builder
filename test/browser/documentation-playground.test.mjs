import { readFile } from 'node:fs/promises'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'
import { strFromU8, unzipSync } from 'fflate'
import { expect, test } from '../helpers/browser-coverage.mjs'
import { addDocumentationPlaygrounds } from '../../scripts/build-docs-playground.mjs'
import {
  buildDocumentationShell,
  renderDocumentationCode,
} from '../../scripts/build-docs-shell.mjs'
import { buildDocumentationEditor, openExport, writeExportFiles } from '../helpers/web-export.mjs'

async function expectSpotlightAt(dialog, control) {
  const guide = dialog.locator('.docs-editor-walkthrough')
  const spotlight = dialog.locator('.docs-editor-spotlight')
  const workspace = dialog.locator('.docs-editor-workspace')
  const tolerance = 2
  const maxPadding = 16

  await expect(spotlight).toHaveCSS('pointer-events', 'none')
  await expect
    .poll(async () => {
      const [target, ring, card, area] = await Promise.all([
        control.boundingBox(),
        spotlight.boundingBox(),
        guide.boundingBox(),
        workspace.boundingBox(),
      ])

      if (!target || !ring || !card || !area) {
        return null
      }

      const margins = [
        target.x - ring.x,
        target.y - ring.y,
        ring.x + ring.width - target.x - target.width,
        ring.y + ring.height - target.y - target.height,
      ]
      const overlapWidth =
        Math.min(card.x + card.width, target.x + target.width) - Math.max(card.x, target.x)
      const overlapHeight =
        Math.min(card.y + card.height, target.y + target.height) - Math.max(card.y, target.y)

      return {
        ringSurroundsTarget: margins.every(
          (margin) => margin >= -tolerance && margin <= maxPadding,
        ),
        cardClearsTarget: overlapWidth <= tolerance || overlapHeight <= tolerance,
        cardFitsWorkspace:
          card.x >= area.x - tolerance &&
          card.y >= area.y - tolerance &&
          card.x + card.width <= area.x + area.width + tolerance &&
          card.y + card.height <= area.y + area.height + tolerance,
      }
    })
    .toEqual({ ringSurroundsTarget: true, cardClearsTarget: true, cardFitsWorkspace: true })
}

test('a standalone documentation page shows read-only source and an interactive preview', async ({
  page,
}, testInfo) => {
  const files = {
    'index.html':
      '<!doctype html><html><head></head><body><section style="display:grid" data-anchor="example-intro"></section></body></html>',
    'chapter.html': '<!doctype html><html><head></head><body><h1>Chapter</h1></body></html>',
  }

  await addDocumentationPlaygrounds(files)

  expect(files['chapter.html']).not.toContain('playground.js')

  let copiedSource = ''
  await page.exposeFunction('captureDocsClipboard', (source) => {
    copiedSource = source
  })
  await page.addInitScript(() => {
    Object.defineProperty(globalThis.navigator, 'clipboard', {
      value: { writeText: globalThis.captureDocsClipboard },
    })
  })

  const root = await writeExportFiles(files, testInfo.outputPath('documentation'))
  await page.goto(pathToFileURL(join(root, 'index.html')).href)

  const frame = page.getByTitle('Example preview')
  const preview = frame.contentFrame()
  const heading = preview.getByRole('heading', { level: 1 })

  await expect(heading).toHaveText('Hello, UI Builder')
  await expect.poll(() => frame.evaluate((element) => element.clientHeight)).toBeLessThan(304)
  const closedHeight = await frame.evaluate((element) => element.clientHeight)

  await preview.getByText('What is a layer?', { exact: true }).click()
  const answer = preview.getByText('A layer stores a component key and its properties.')
  await expect(answer).toBeVisible()
  await expect
    .poll(() => frame.evaluate((element) => element.clientHeight))
    .toBeGreaterThan(closedHeight)

  await page.getByRole('button', { name: 'Source', exact: true }).click()
  await page.setViewportSize({ width: 390, height: 844 })

  const source = page.getByRole('region', { name: 'Builder JSON source' })
  await expect(source).toBeVisible()
  await expect(page.locator('textarea, [contenteditable]')).toHaveCount(0)
  expect(JSON.parse(await source.textContent()).nodes[0].props.text).toBe('Hello, UI Builder')
  const fitsViewport = await page.evaluate(
    () => globalThis.document.documentElement.scrollWidth <= globalThis.innerWidth,
  )
  expect(fitsViewport).toBe(true)

  await page.getByRole('button', { name: 'Copy JSON' }).click()

  await expect(page.getByRole('status')).toHaveText('JSON copied.')
  expect(copiedSource).toBe(await source.textContent())

  await page.getByRole('button', { name: 'Preview', exact: true }).click()

  await expect(heading).toHaveText('Hello, UI Builder')
  await expect(answer).toBeVisible()
})

test('the mobile preview scrolls and its links open the matching page', async ({
  page,
}, testInfo) => {
  const files = {
    'index.html':
      '<!doctype html><html><head></head><body><section data-anchor="example-editor"></section></body></html>',
  }

  await addDocumentationPlaygrounds(files)

  const root = await writeExportFiles(files, testInfo.outputPath('preview-navigation'))
  await page.goto(pathToFileURL(join(root, 'index.html')).href)

  const frame = page.getByTitle('Example preview')
  const preview = frame.contentFrame()
  const viewport = page.getByRole('region', { name: 'Rendered example' })
  const scrollSpace = () =>
    viewport.evaluate((element) => element.scrollHeight - element.clientHeight)
  const frameWidth = () => frame.evaluate((element) => element.contentWindow.innerWidth)

  await page.getByRole('button', { name: 'Mobile', exact: true }).click()
  await expect.poll(frameWidth).toBe(390)
  await expect
    .poll(() =>
      frame.evaluate((element) => {
        const main = element.contentDocument?.querySelector('main')
        return main && element.clientHeight >= Math.ceil(main.getBoundingClientRect().height)
      }),
    )
    .toBe(true)
  await expect.poll(scrollSpace).toBeGreaterThan(0)

  await expect(page.getByRole('group', { name: 'Preview navigation' })).toHaveCount(0)
  await viewport.press('End')
  await expect.poll(() => viewport.evaluate((element) => element.scrollTop)).toBeGreaterThan(0)
  await expect(preview.getByRole('heading', { name: 'Content design' })).toBeInViewport()
  await preview.getByRole('link', { name: 'Explore our work' }).click()

  await expect(preview.getByRole('heading', { name: 'Our work', exact: true })).toBeVisible()
  await expect(page.locator('.docs-playground-page summary')).toHaveText(/Page\s*Our work/)
})

test('the Commerce example renders two cards from the same catalog record', async ({
  page,
}, testInfo) => {
  const files = {
    'index.html':
      '<!doctype html><html><head></head><body><section data-anchor="example-catalog"></section></body></html>',
  }

  await addDocumentationPlaygrounds(files)

  const root = await writeExportFiles(files, testInfo.outputPath('commerce-example'))
  await page.goto(pathToFileURL(join(root, 'index.html')).href)

  const preview = page.frameLocator('iframe[title="Example preview"]')
  const product = preview.getByRole('heading', { name: 'Studio Mug', exact: true })

  await expect(preview.getByRole('heading', { name: 'Featured product' })).toBeVisible()
  await expect(product).toBeVisible()

  await page.setViewportSize({ width: 390, height: 844 })
  const pageMenu = page.locator('.docs-playground-page summary')
  await pageMenu.press('Enter')
  const catalog = page.getByRole('button', { name: 'Catalog', exact: true })
  await expect(catalog).toBeInViewport()
  await catalog.click()
  await expect(pageMenu).toBeFocused()

  await expect(preview.getByRole('heading', { name: 'Catalog', exact: true })).toBeVisible()
  await expect(product).toBeVisible()
  await expect(preview.getByText('$24.00', { exact: true })).toBeVisible()
})

test('hosted examples run the Builder website preview with assets and interactions', async ({
  page,
  baseURL,
}) => {
  const files = {
    'index.html':
      '<!doctype html><html><head></head><body><section data-anchor="example-storefront-header"></section><section data-anchor="example-table-date-range"></section></body></html>',
  }

  await addDocumentationPlaygrounds(files)
  await buildDocumentationEditor(files)
  await openExport(page, baseURL, files)

  const storefront = page.locator('[data-anchor="example-storefront-header"]')
  const preview = storefront.frameLocator('iframe[title="Example preview"]')
  const products = preview.locator('[data-catalog] [data-category]:visible')
  await expect(products).toHaveCount(6)
  await expect
    .poll(() =>
      preview
        .locator('[data-catalog] img')
        .evaluateAll((images) => images.filter((image) => image.naturalWidth > 0).length),
    )
    .toBe(6)
  await expect(
    preview.getByRole('button', { name: 'Search', exact: true }).locator('svg'),
  ).toBeVisible()

  const search = preview.getByRole('searchbox')
  await search.fill('mug')
  await search.press('Enter')
  await expect(products).toHaveCount(1)
  await preview.getByRole('button', { name: 'Delivery location', exact: true }).click()
  const location = preview.getByRole('dialog')
  await location.locator('input[name="city"]').fill('Example City')
  await location.locator('input[name="postalCode"]').fill('12345')
  await location.getByRole('button', { name: 'Save location' }).click()
  await preview.getByRole('button', { name: 'Add to bag', exact: true }).first().click()
  await preview.getByRole('link', { name: 'Bag, 1 item', exact: true }).click()
  await expect(preview.getByRole('heading', { name: 'Your shopping bag' })).toBeVisible()
  await expect(storefront.locator('.docs-playground-page summary')).toHaveText(/Page\s*Bag/)
  await preview.getByRole('link', { name: 'Go to checkout' }).click()
  await expect(preview.locator('input[name="city"]')).toHaveValue('Example City')
  await expect(storefront.locator('.docs-playground-page summary')).toHaveText(/Page\s*Checkout/)

  await page.setViewportSize({ width: 390, height: 844 })
  const dates = page
    .locator('[data-anchor="example-table-date-range"]')
    .frameLocator('iframe[title="Example preview"]')
  const orders = dates.locator('tbody tr:visible')
  await expect(orders).toHaveCount(4)
  await dates.getByLabel('Start date').fill('2026-04-08')
  await dates.getByLabel('End date').fill('2026-04-12')
  await dates.getByRole('button', { name: 'Apply' }).click()
  await expect(orders).toHaveCount(2)
  await dates.getByRole('button', { name: 'Clear', exact: true }).click()
  await expect(orders).toHaveCount(4)
})

test('the documentation editor changes and resets an example without changing its source', async ({
  page,
  baseURL,
}) => {
  const files = {
    'index.html':
      '<!doctype html><html><head><meta charset="utf-8"></head><body><section data-anchor="example-editor"></section></body></html>',
  }

  await page.setViewportSize({ width: 1280, height: 800 })
  await addDocumentationPlaygrounds(files)
  await buildDocumentationEditor(files)
  await openExport(page, baseURL, files)
  await page.getByRole('button', { name: 'Mobile', exact: true }).click()
  await page.getByRole('button', { name: 'Try in Builder' }).click()

  const dialog = page.getByRole('dialog', { name: 'UI Builder playground' })
  const workspace = dialog.frameLocator('iframe[title="Builder workspace"]')
  const canvas = workspace.frameLocator('iframe[title="Page canvas"]')
  const heading = canvas.getByRole('heading', { level: 1 })
  const headingLayer = canvas.locator('[data-node-id="studio-title"]')

  const walkthrough = dialog.getByRole('region', { name: 'Make your first edit', exact: true })
  const hideWalkthrough = walkthrough.getByRole('button', { name: 'Hide walkthrough', exact: true })
  const showWalkthrough = dialog.getByRole('button', { name: 'Show walkthrough', exact: true })
  const spotlight = dialog.locator('.docs-editor-spotlight')
  const stepTitle = walkthrough.locator('.docs-editor-step-title')
  const status = walkthrough.getByRole('status')
  const previous = walkthrough.getByRole('button', { name: 'Back', exact: true })
  const next = walkthrough.getByRole('button', { name: 'Next', exact: true })
  const editHeading = walkthrough.getByRole('button', {
    name: 'Edit the hero heading',
    exact: true,
  })
  const properties = workspace.getByRole('region', { name: 'Properties' })
  const text = properties.getByRole('textbox', { name: 'Text', exact: true })

  await expect(editHeading).toBeInViewport()
  await expect(stepTitle).toHaveCount(1)
  await expect(next).toBeVisible()
  await expect(text).toBeFocused()
  await expectSpotlightAt(dialog, text)
  await expect(workspace.getByRole('button', { name: 'Mobile', exact: true })).toHaveAttribute(
    'aria-pressed',
    'true',
  )
  const heroSurface = canvas.locator('[data-node-id="studio-hero"] > .block-preview')
  await expect(heroSurface).toHaveCSS('background-color', 'rgb(24, 40, 74)')
  await expect(heroSurface).toHaveCSS('padding-left', '20px')
  await expect(headingLayer.getByRole('button', { name: /Select Heading/ })).toHaveAttribute(
    'aria-pressed',
    'true',
  )
  await expect(heading).toHaveText('Make room for good ideas.')

  await text.click()
  await text.fill('An edited heading')
  await expect(heading).toHaveText('An edited heading')
  await hideWalkthrough.click()
  await expect(walkthrough).toBeHidden()
  await expect(spotlight).toBeHidden()
  await expect(text).toHaveValue('An edited heading')
  await showWalkthrough.click()
  await expect(status).toHaveText(/^Step 1 of \d+$/)
  await editHeading.click()
  await expectSpotlightAt(dialog, text)
  await expect(text).toBeFocused()
  await expect(text).toHaveValue('An edited heading')

  await properties.getByRole('button', { name: 'Delete layer' }).click()
  await expect(heading).toHaveCount(0)
  await workspace.getByRole('button', { name: 'Undo', exact: true }).click()
  await expect(heading).toHaveText('An edited heading')

  const desktop = workspace.getByRole('button', { name: 'Desktop', exact: true })
  await desktop.click()
  await expect(desktop).toHaveAttribute('aria-pressed', 'true')
  const mobile = workspace.getByRole('button', { name: 'Mobile', exact: true })
  await mobile.click()
  await expect(mobile).toHaveAttribute('aria-pressed', 'true')

  await dialog.getByRole('button', { name: 'Reset example' }).click()
  await expect(heading).toHaveText('Make room for good ideas.')

  await dialog.getByRole('button', { name: 'Close editor' }).click()
  await page.getByRole('button', { name: 'Source', exact: true }).click()

  const source = page.getByRole('region', { name: 'Builder JSON source' })
  await expect(source).toContainText('Make room for good ideas.')
  await expect(source).not.toContainText('An edited heading')

  await page.reload()
  await page.setViewportSize({ width: 390, height: 844 })
  await page.locator('.docs-playground-page summary').click()
  await page.getByRole('button', { name: 'Our work', exact: true }).click()
  const previewWidth = await page
    .getByTitle('Example preview')
    .evaluate((frame) => frame.clientWidth)
  await page.getByRole('button', { name: 'Try in Builder' }).click()
  await expect(canvas.getByRole('heading', { name: 'Our work', exact: true })).toBeVisible()
  expect(
    await canvas.locator('body').evaluate((body) => body.ownerDocument.defaultView.innerWidth),
  ).toBe(previewWidth)

  await expect(stepTitle).toHaveCount(1)
  await expect(stepTitle).toHaveText('Edit the hero heading')
  await expect(spotlight).toBeHidden()
  await expect(previous).toBeDisabled()

  const frame = dialog.getByTitle('Builder workspace')
  const compactHeight = await frame.evaluate((element) => element.clientHeight)
  expect(compactHeight).toBeGreaterThan(620)
  await next.click()
  await expect(stepTitle).toHaveText('Add the FAQ')
  await expect(status).toHaveText(/^Step 2 of \d+$/)
  await previous.click()
  await expect(stepTitle).toHaveText('Edit the hero heading')

  await hideWalkthrough.click()
  await expect(walkthrough).toBeHidden()
  await expect(spotlight).toBeHidden()
})

test.describe('touch selection in the playground', () => {
  test.use({ hasTouch: true, isMobile: true, viewport: { width: 390, height: 844 } })

  test('a tap on the studio text selects it and keeps the canvas open', async ({
    page,
    baseURL,
  }) => {
    const files = {
      'index.html': `<!doctype html><html><head><meta name="viewport" content="width=device-width, initial-scale=1"></head><body style="margin:16px"><section data-anchor="example-editor"></section></body></html>`,
    }
    await addDocumentationPlaygrounds(files)
    await buildDocumentationEditor(files)
    await openExport(page, baseURL, files)
    await page.getByRole('button', { name: 'Try in Builder' }).tap()

    const playground = page.getByRole('dialog', { name: 'UI Builder playground' })
    const workspace = playground.frameLocator('iframe[title="Builder workspace"]')
    const tabs = workspace.getByRole('group', { name: 'Mobile workspace' })
    const canvasTab = tabs.getByRole('button', { name: 'Canvas', exact: true })
    const propertiesTab = tabs.getByRole('button', { name: 'Properties', exact: true })
    await expect(propertiesTab).toHaveAttribute('aria-pressed', 'true')
    await playground.getByRole('button', { name: 'Hide walkthrough' }).tap()
    await canvasTab.tap()

    const canvas = workspace.frameLocator('iframe[title="Page canvas"]')
    const intro = 'We design clear, welcoming websites for people doing thoughtful work.'
    const layer = canvas.locator('[data-component="text"]').filter({ hasText: intro })
    await layer.tap()
    await expect(canvasTab).toHaveAttribute('aria-pressed', 'true')
    await expect(layer).toBeVisible()

    await propertiesTab.tap()
    await expect(workspace.getByRole('textbox', { name: 'Text', exact: true })).toHaveValue(intro)
  })
})

test('the code panel preserves whitespace and renders source as text', async ({
  page,
}, testInfo) => {
  const files = {
    'index.html':
      '<!doctype html><html><head></head><body><section data-anchor="example-code-panel"></section></body></html>',
  }

  await addDocumentationPlaygrounds(files)

  const root = await writeExportFiles(files, testInfo.outputPath('code-panel-example'))
  await page.goto(pathToFileURL(join(root, 'index.html')).href)

  const preview = page.frameLocator('iframe[title="Example preview"]')
  const code = preview.locator('pre > code')

  await expect(preview.getByText('Vue template', { exact: true })).toBeVisible()
  await expect(code.locator('.token.tag').first()).toBeVisible()
  expect(await code.textContent()).toBe('<template>\n  <h1>Hello, Builder</h1>\n</template>')
  await expect(preview.getByRole('heading')).toHaveCount(0)
})

test('the configured editor shows only the requested panel tabs', async ({ page, baseURL }) => {
  const files = {
    'index.html':
      '<!doctype html><html><head></head><body><section data-anchor="example-panels"></section></body></html>',
  }

  await addDocumentationPlaygrounds(files)
  await buildDocumentationEditor(files)
  await openExport(page, baseURL, files)
  await page.getByRole('button', { name: 'Try in Builder' }).click()

  const workspace = page.frameLocator('iframe[title="Builder workspace"]')
  const tabs = workspace.getByRole('group', { name: 'Workspace panels' })

  await expect(tabs.getByRole('button', { name: 'Page layers' })).toHaveAttribute(
    'aria-pressed',
    'true',
  )
  await expect(tabs.getByRole('button', { name: 'Reuse' })).toHaveCount(0)
  await tabs.getByRole('button', { name: 'Components' }).click()
  await expect(workspace.getByRole('region', { name: 'Library', exact: true })).toBeVisible()
})

test('Library guide links focus the matching insert action in the live editor', async ({
  page,
  baseURL,
}) => {
  const files = {
    'index.html': `<!doctype html><html><head><meta charset="utf-8">
      <script src="./documentation-shell.js"></script></head><body>
      <article data-anchor="docs-article">
        <section data-anchor="example-library">
          <p class="copy">Try adding a [Code panel](builder:example-library/code-panel) or an [FAQ section](builder:example-library/faq-section).</p>
        </section>
      </article>
    </body></html>`,
    'documentation-shell.js': await buildDocumentationShell(),
  }

  await addDocumentationPlaygrounds(files)
  await buildDocumentationEditor(files)
  await openExport(page, baseURL, files)

  await expect(page.getByRole('button', { name: 'Try in Builder' })).toBeVisible()
  await expect(page.locator('.docs-guide-links')).toHaveCount(0)
  const docsUrl = page.url()
  const codePanelLink = page.getByRole('link', { name: 'Code panel', exact: true })
  await codePanelLink.click()
  await expect(page).toHaveURL(docsUrl)

  const playground = page.getByRole('dialog', { name: 'UI Builder playground' })
  const close = playground.getByRole('button', { name: 'Close editor' })
  const workspace = playground.frameLocator('iframe[title="Builder workspace"]')
  const library = workspace.getByRole('region', { name: 'Library', exact: true })
  const codePanel = library.getByRole('button', { name: 'Add Code panel' })
  await expect(codePanel).toBeFocused()
  await expect(codePanel).toHaveAttribute('data-library-highlight', 'true')

  const canvas = workspace.frameLocator('iframe[title="Page canvas"]')
  const codePanels = canvas.locator('.ui-code-panel')
  await expect(codePanels).toHaveCount(1)

  await page.keyboard.press('Enter')
  await expect(codePanels).toHaveCount(2)
  await close.click()
  await expect(codePanelLink).toBeFocused()
  await page.getByRole('link', { name: 'FAQ section', exact: true }).click()
  await expect(codePanels).toHaveCount(2)

  const faq = library.getByRole('button', { name: 'Add FAQ section' })
  await expect(library.getByRole('button', { name: 'Blocks', exact: true })).toHaveAttribute(
    'aria-pressed',
    'true',
  )
  await expect(faq).toBeFocused()
  await expect(faq).toBeInViewport()
  await expect(faq).toHaveAttribute('data-library-highlight', 'true')
  await expect(
    playground.getByRole('region', { name: 'Explore the Library', exact: true }),
  ).toBeVisible()
})

for (const width of [1440, 390]) {
  test(`the About page walkthrough advances after each completed action at ${width}px`, async ({
    page,
    baseURL,
  }) => {
    const files = {
      'index.html':
        '<!doctype html><html><head><meta name="viewport" content="width=device-width, initial-scale=1"></head><body><section data-anchor="example-intro"></section></body></html>',
    }

    await page.setViewportSize({ width, height: width === 390 ? 667 : 844 })
    await addDocumentationPlaygrounds(files)
    await buildDocumentationEditor(files)
    await openExport(page, baseURL, files)
    await page.getByRole('button', { name: 'Try in Builder' }).click()

    const dialog = page.getByRole('dialog', { name: 'UI Builder playground' })
    const workspace = dialog.frameLocator('iframe[title="Builder workspace"]')
    const next = dialog.getByRole('button', { name: 'Next', exact: true })
    const pagePicker = workspace.getByRole('combobox', { name: 'Page', exact: true })

    await expect(next).toBeDisabled()
    await workspace.getByRole('textbox', { name: 'Text', exact: true }).fill('My first page')
    const addPage = workspace.getByRole('button', { name: 'Add page', exact: true })
    await expectSpotlightAt(dialog, addPage)
    await expect(next).toBeDisabled()
    await addPage.click()
    const pageForm = workspace.getByRole('dialog', { name: 'Add page', exact: true })
    const name = pageForm.getByRole('textbox', { name: 'Name', exact: true })
    const callout = dialog.getByRole('region', { name: 'Try a small page', exact: true })
    await expect(name).toBeFocused()
    await expect
      .poll(async () => {
        const [form, guide] = await Promise.all([pageForm.boundingBox(), callout.boundingBox()])

        if (!form || !guide) {
          return false
        }

        const horizontalGap = Math.max(
          form.x - guide.x - guide.width,
          guide.x - form.x - form.width,
        )
        const verticalGap = Math.max(
          form.y - guide.y - guide.height,
          guide.y - form.y - form.height,
        )

        return (
          (horizontalGap >= -1 && horizontalGap <= 24 && verticalGap <= 0) ||
          (verticalGap >= -1 && verticalGap <= 24 && horizontalGap <= 0)
        )
      })
      .toBe(true)
    await name.fill('About')
    await expect(next).toBeDisabled()
    await pageForm.getByRole('button', { name: 'Save page', exact: true }).click()

    await expect(pageForm).toBeHidden()
    await expect(callout.getByRole('status')).toHaveText('Step 3 of 7')
    await expect(pagePicker.locator('option:checked')).toHaveText('About')
    await expectSpotlightAt(dialog, pagePicker)
    await expect(pagePicker).toBeFocused()
    await expect(next).toBeDisabled()
    await pagePicker.selectOption({ label: 'Home' })

    const addButton = workspace.getByRole('button', { name: 'Add Button', exact: true })
    await expectSpotlightAt(dialog, addButton)
    await expect(next).toBeDisabled()
    await addButton.click()

    const action = workspace.getByRole('combobox', { name: 'On press', exact: true })
    await expectSpotlightAt(dialog, action)
    await expect(next).toBeDisabled()
    await action.selectOption({ label: 'Go to page' })

    const destination = workspace.getByRole('combobox', { name: 'Destination', exact: true })
    await expectSpotlightAt(dialog, destination)
    await destination.selectOption({ label: 'Home' })
    await expect(callout.getByRole('status')).toHaveText('Step 6 of 7')
    await expect(next).toBeDisabled()
    await destination.selectOption({ label: 'About' })

    const preview = workspace.getByRole('button', { name: 'Preview', exact: true })
    await expectSpotlightAt(dialog, preview)
    await preview.click()
    const website = workspace.frameLocator('iframe[title="Website preview"]')
    await expect(website.getByRole('heading', { name: 'My first page' })).toBeVisible()
    await expect(callout.getByRole('status')).toHaveText('Step 7 of 7')
    await expect(callout.getByRole('button', { name: 'Done', exact: true })).toBeDisabled()
    await website.getByRole('link', { name: 'Continue', exact: true }).click()
    await expect
      .poll(() => website.locator('body').evaluate((body) => body.ownerDocument.location.hash))
      .toBe('#/about')
    await expect(dialog.getByText('Walkthrough complete', { exact: true })).toBeVisible()
    await expect(callout).toBeHidden()
  })
}

test('the Code panel walkthrough follows the newly added layer and starts over on reset', async ({
  page,
  baseURL,
}) => {
  const files = {
    'index.html':
      '<!doctype html><html><head><meta name="viewport" content="width=device-width, initial-scale=1"></head><body><section data-anchor="example-library"></section></body></html>',
  }

  await page.setViewportSize({ width: 390, height: 844 })
  await addDocumentationPlaygrounds(files)
  await buildDocumentationEditor(files)
  await openExport(page, baseURL, files)
  await page.getByRole('button', { name: 'Try in Builder' }).click()

  const dialog = page.getByRole('dialog', { name: 'UI Builder playground' })
  const walkthrough = dialog.locator('.docs-editor-walkthrough')
  const previous = walkthrough.getByRole('button', { name: 'Back', exact: true })
  const next = walkthrough.getByRole('button', { name: 'Next', exact: true })
  const status = walkthrough.getByRole('status')
  const workspace = dialog.frameLocator('iframe[title="Builder workspace"]')
  const addCodePanel = workspace.getByRole('button', { name: 'Add Code panel', exact: true })
  const code = workspace.getByRole('textbox', { name: 'Code', exact: true })
  const originalSnippet = '<template>\n  <h1>Hello, Builder</h1>\n</template>'
  const editedSnippet = 'npm run build'

  await expect(addCodePanel).toHaveAttribute('data-library-highlight', 'true')
  await addCodePanel.click()
  await next.click()
  await expect(code).toHaveAttribute('data-guide-highlight', 'true')
  await expect(code).toBeFocused()
  await expect(code).toHaveValue('npm run dev')
  await code.fill(editedSnippet)

  await previous.click()
  await expect(status).toHaveText('Step 1 of 2')
  await expect(addCodePanel).toBeFocused()
  await next.click()
  await expect(code).toHaveValue(editedSnippet)

  const mobileWorkspace = workspace.getByRole('group', { name: 'Mobile workspace', exact: true })
  await mobileWorkspace.getByRole('button', { name: 'Canvas', exact: true }).click()
  const canvas = workspace.frameLocator('iframe[title="Page canvas"]')
  const snippets = canvas.locator('.ui-code-panel pre > code')
  await expect(snippets).toHaveText([originalSnippet, editedSnippet])

  await dialog.getByRole('button', { name: 'Reset example', exact: true }).click()
  await expect(status).toHaveText('Step 1 of 2')
  await expect(addCodePanel).toHaveAttribute('data-library-highlight', 'true')
  await mobileWorkspace.getByRole('button', { name: 'Canvas', exact: true }).click()
  await expect(snippets).toHaveText([originalSnippet])
})

test('the mobile FAQ walkthrough guides each edit in the same workspace', async ({
  page,
  baseURL,
}) => {
  const files = {
    'index.html':
      '<!doctype html><html><head><meta name="viewport" content="width=device-width, initial-scale=1"></head><body><section data-anchor="example-library-blocks"></section></body></html>',
  }

  await page.setViewportSize({ width: 390, height: 844 })
  await addDocumentationPlaygrounds(files)
  await buildDocumentationEditor(files)
  await openExport(page, baseURL, files)
  await page.getByRole('button', { name: 'Try in Builder' }).click()

  const dialog = page.getByRole('dialog', { name: 'UI Builder playground' })
  const workspace = dialog.frameLocator('iframe[title="Builder workspace"]')
  const next = dialog.getByRole('button', { name: 'Next', exact: true })
  const done = dialog.getByRole('button', { name: 'Done', exact: true })
  const addFaq = workspace.getByRole('button', { name: 'Add FAQ section', exact: true })

  await expect(addFaq).toHaveAttribute('data-library-highlight', 'true')
  await addFaq.click()
  await next.click()

  const question = workspace.getByRole('textbox', { name: 'Question', exact: true })
  await expect(question).toHaveAttribute('data-guide-highlight', 'true')
  await expect(question).toBeFocused()
  await expectSpotlightAt(dialog, question)
  await question.click()
  await question.fill('How long does delivery take?')
  await next.click()

  const answer = workspace.getByRole('textbox', { name: 'Answer', exact: true })
  await expect(answer).toHaveAttribute('data-guide-highlight', 'true')
  await expect(question).toHaveValue('How long does delivery take?')
  await answer.fill('Orders ship in two business days.')
  await next.click()

  const preview = workspace.getByRole('button', { name: 'Preview', exact: true })
  await expect(done).toBeVisible()
  await expect(preview).toHaveAttribute('data-guide-highlight', 'true')
  await preview.click()

  const website = workspace.frameLocator('iframe[title="Website preview"]')
  await expect(website.getByText('When is it available?', { exact: true })).toBeVisible()
  await website.getByText('How long does delivery take?', { exact: true }).click()
  await expect(
    website.getByText('Orders ship in two business days.', { exact: true }),
  ).toBeVisible()
  await done.click()
  await expect(dialog.locator('.docs-editor-walkthrough')).toBeHidden()
  await expect(dialog.locator('.docs-editor-spotlight')).toBeHidden()
  await expect(website.getByText('When is it available?', { exact: true })).toBeVisible()
})

test('the Stock notice guide lets readers insert, edit, and save a registered component', async ({
  page,
  baseURL,
}) => {
  const files = {
    'index.html': `<!doctype html><html><head><meta charset="utf-8">
      <script src="./documentation-shell.js"></script></head><body>
      <article data-anchor="docs-article">
        <section data-anchor="example-inventory">
          <p class="copy">[Find Stock notice in Library](builder:example-inventory/stock-notice).</p>
        </section>
      </article>
    </body></html>`,
    'documentation-shell.js': await buildDocumentationShell(),
  }

  await addDocumentationPlaygrounds(files)
  await buildDocumentationEditor(files)
  await openExport(page, baseURL, files)
  await page.getByRole('link', { name: 'Find Stock notice in Library' }).click()

  const playground = page.getByRole('dialog', { name: 'UI Builder playground' })
  const workspace = playground.frameLocator('iframe[title="Builder workspace"]')
  const library = workspace.getByRole('region', { name: 'Library', exact: true })
  const addNotice = library.getByRole('button', { name: 'Add Stock notice', exact: true })

  await expect(library.getByRole('button', { name: 'Elements', exact: true })).toHaveAttribute(
    'aria-pressed',
    'true',
  )
  await expect(addNotice).toBeFocused()
  await addNotice.click()

  const properties = workspace.getByRole('region', { name: 'Properties', exact: true })
  const message = properties.getByRole('textbox', { name: 'Message', exact: true })
  const canvas = workspace.frameLocator('iframe[title="Page canvas"]')
  const editedMessage = 'Back in stock this Friday'

  await expect(properties.getByRole('button', { name: 'Content', exact: true })).toHaveAttribute(
    'aria-pressed',
    'true',
  )
  await expect(message).toHaveValue('Ready to ship')
  await expect(canvas.getByText('Ready to ship', { exact: true })).toBeVisible()
  await message.fill(editedMessage)
  await expect(canvas.getByText(editedMessage, { exact: true })).toBeVisible()

  const [download] = await Promise.all([
    page.waitForEvent('download'),
    workspace.getByRole('button', { name: 'Save project JSON' }).click(),
  ])
  const saved = JSON.parse(await readFile(await download.path(), 'utf8'))
  const savedPage = saved.pages.find(({ id }) => id === saved.homePageId)

  expect(savedPage.nodes).toContainEqual(
    expect.objectContaining({
      type: 'inventory/stock-notice',
      props: expect.objectContaining({ text: editedMessage }),
    }),
  )
})

test('inline Stock notice links open and highlight each field in the Builder', async ({
  page,
  baseURL,
}) => {
  const files = {
    'index.html': `<!doctype html><html><head><meta charset="utf-8">
      <script src="./documentation-shell.js"></script></head><body>
      <section data-anchor="example-inventory"></section>
      <article data-anchor="docs-article">
        <ol>
          <li>Open [Library → Elements](builder:example-inventory/stock-notice).</li>
          <li>In [Properties → Content](builder:example-inventory/stock-message), change Message.</li>
        </ol>
        <p class="copy">
          Use [Component options → Low stock](builder:example-inventory/stock-low)
          and [Content → Photo](builder:example-inventory/stock-photo).
        </p>
      </article>
    </body></html>`,
    'documentation-shell.js': await buildDocumentationShell(),
  }

  await addDocumentationPlaygrounds(files)
  await buildDocumentationEditor(files)
  await openExport(page, baseURL, files)

  await expect(page.getByRole('link', { name: 'Library → Elements', exact: true })).toHaveAttribute(
    'href',
    /example=example-inventory&focus=stock-notice$/,
  )
  await expect(
    page.getByRole('link', { name: 'Properties → Content', exact: true }),
  ).toHaveAttribute('href', /example=example-inventory&focus=stock-message$/)
  await page.getByRole('link', { name: 'Component options → Low stock', exact: true }).click()

  const playground = page.getByRole('dialog', { name: 'UI Builder playground' })
  const workspace = playground.frameLocator('iframe[title="Builder workspace"]')
  const lowStock = workspace.getByRole('checkbox', { name: 'Low stock', exact: true })
  await expect(lowStock).toBeChecked()
  await expect(lowStock).toBeFocused()
  await expect(lowStock).toHaveAttribute('data-guide-highlight', 'true')

  await playground.getByRole('button', { name: 'Close editor' }).click()
  await page.setViewportSize({ width: 390, height: 844 })
  await page.getByRole('link', { name: 'Content → Photo', exact: true }).click()

  const photo = workspace.getByRole('textbox', { name: 'Photo', exact: true })
  await expect(photo).toBeFocused()
  await expect(photo).toBeInViewport()
  await expect(photo).toHaveAttribute('data-guide-highlight', 'true')
})

test('walkthrough links open a guided editor at the named control', async ({ page, baseURL }) => {
  const files = {
    'index.html': `<!doctype html><html><head><meta charset="utf-8">
      <script src="./documentation-shell.js"></script></head><body>
      <section data-anchor="example-editor"></section>
      <article data-anchor="docs-article">
        <ol>
          <li>In [Properties](builder:example-editor/hero-heading), replace the heading.</li>
          <li>Open [Library → Blocks](builder:example-editor/faq-section). Add the FAQ section.</li>
          <li>Choose [Preview](builder:example-editor/website-preview) to test the link.</li>
          <li>[Style the heading](builder:example-editor/mobile-heading) on mobile.</li>
        </ol>
      </article>
    </body></html>`,
    'documentation-shell.js': await buildDocumentationShell(),
  }

  await addDocumentationPlaygrounds(files)
  await buildDocumentationEditor(files)
  await openExport(page, baseURL, files)

  const example = page.getByRole('region', { name: 'Live example' })
  await expect(example.getByRole('button', { name: 'Try in Builder' })).toBeVisible()
  await expect(page.locator('.docs-guide-links')).toHaveCount(0)
  await expect(page.getByRole('link', { name: 'Preview', exact: true })).toHaveAttribute(
    'href',
    /focus=website-preview$/,
  )

  await page.setViewportSize({ width: 390, height: 844 })
  await page.getByRole('link', { name: 'Properties', exact: true }).click()
  const playground = page.getByRole('dialog', { name: 'UI Builder playground' })
  const workspace = playground.frameLocator('iframe[title="Builder workspace"]')
  await expect(workspace.getByRole('note', { name: 'Editor guide' })).toContainText(
    'Replace the hero heading',
  )
  const properties = workspace.getByRole('region', { name: 'Properties', exact: true })
  const mobileWorkspace = workspace.getByRole('group', { name: 'Mobile workspace', exact: true })
  await expect(mobileWorkspace.getByRole('button', { name: 'Properties' })).toHaveAttribute(
    'aria-pressed',
    'true',
  )
  await expect(workspace.getByRole('region', { name: 'Canvas', exact: true })).toBeHidden()
  const textField = properties.getByRole('textbox', { name: 'Text', exact: true })
  await expect(textField).toBeFocused()
  await expect(textField).toBeInViewport()
  const editorFits = await workspace
    .locator('html')
    .evaluate((html) => html.scrollWidth <= html.clientWidth)
  expect(editorFits).toBe(true)

  await playground.getByRole('button', { name: 'Close editor' }).click()
  await page.getByRole('link', { name: 'Library → Blocks', exact: true }).click()
  await expect(workspace.getByRole('note', { name: 'Editor guide' })).toContainText(
    'Add FAQ section',
  )
  await expect(mobileWorkspace.getByRole('button', { name: 'Project' })).toHaveAttribute(
    'aria-pressed',
    'true',
  )
  const library = workspace.getByRole('region', { name: 'Library', exact: true })
  await expect(library.getByRole('button', { name: 'Blocks', exact: true })).toHaveAttribute(
    'aria-pressed',
    'true',
  )
  await expect(library.getByRole('button', { name: 'Add FAQ section' })).toBeFocused()

  await playground.getByRole('button', { name: 'Close editor' }).click()
  await page.getByRole('link', { name: 'Style the heading', exact: true }).click()
  await expect(properties.getByRole('button', { name: 'Design', exact: true })).toHaveAttribute(
    'aria-pressed',
    'true',
  )
  await expect(properties.getByRole('combobox', { name: 'Apply styles to' })).toBeFocused()
})

test('prose on a chapter without a playground formats code and links to Builder destinations', async ({
  page,
  baseURL,
}) => {
  const files = {
    'index.html': renderDocumentationCode(`<!doctype html><html><head><meta charset="utf-8">
      <script src="./documentation-shell.js"></script></head><body>
      <article data-anchor="docs-article">
        <p class="copy">Use \`inventoryDefinition\` and \`loadRuntime\` with \`inventory/stock-notice\`.</p>
        <p class="copy">Use [Export → Project checks](builder:example-export/project-checks).
          Open [Reuse → Components](builder:example-shared/reuse-components).
          Toggle [Skeleton loader](builder:example-responsive/skeleton-loader).</p>
        <pre>\`Leave this code block as written\`</pre>
      </article>
    </body></html>`),
    'documentation-shell.js': await buildDocumentationShell(),
  }

  await addDocumentationPlaygrounds(files)
  await buildDocumentationEditor(files)
  await openExport(page, baseURL, files)

  expect(files['index.html']).toContain('<code class="docs-inline-code">inventoryDefinition</code>')
  await expect(page.locator('p code')).toHaveText([
    'inventoryDefinition',
    'loadRuntime',
    'inventory/stock-notice',
  ])
  await expect(page.locator('pre')).toHaveText(/`Leave this code block as written`/)

  const docsUrl = page.url()
  await page.getByRole('link', { name: 'Export → Project checks', exact: true }).click()
  await expect(page).toHaveURL(docsUrl)
  const playground = page.getByRole('dialog', { name: 'UI Builder playground' })
  const workspace = playground.frameLocator('iframe[title="Builder workspace"]')
  const close = playground.getByRole('button', { name: 'Close editor' })
  const dialog = workspace.getByRole('dialog', { name: 'Export project' })
  await expect(dialog.getByRole('heading', { name: 'Project checks' })).toBeFocused()
  await expect(
    playground.getByRole('region', { name: 'Export a practice site', exact: true }),
  ).toBeVisible()

  await close.click()
  await page.getByRole('link', { name: 'Reuse → Components', exact: true }).click()
  const components = workspace.getByRole('region', { name: 'Components', exact: true })
  await expect(components.getByRole('heading', { name: 'Components' })).toBeFocused()
  await expect(components.getByRole('button', { name: 'Add Service card' })).toBeVisible()

  await close.click()
  await page.getByRole('link', { name: 'Skeleton loader', exact: true }).click()
  const skeleton = workspace.getByRole('checkbox', { name: 'Skeleton loader', exact: true })
  await expect(skeleton).toBeFocused()
  await skeleton.check()

  await playground.getByRole('button', { name: 'Next', exact: true }).click()
  const showLoading = workspace.getByRole('checkbox', { name: 'Show loading states' })
  await expect(showLoading).toBeFocused()
  await showLoading.check()
  const preview = workspace.frameLocator('iframe[title="Page preview"]')
  await expect(preview.locator('[aria-busy="true"]').first()).toBeVisible()
})

test('documentation links focus layer properties and toolbar controls without editing the example', async ({
  page,
  baseURL,
}) => {
  const files = {
    'index.html': `<!doctype html><html><head><meta charset="utf-8">
      <script src="./documentation-shell.js"></script></head><body>
      <article data-anchor="docs-article">
        <p class="copy">[Change the destination](builder:example-actions/button-destination).</p>
        <p class="copy">[Wrap long lines](builder:example-code-panel/wrap-lines).</p>
        <p class="copy">[Save project JSON](builder:example-persistence/save-project).</p>
      </article>
    </body></html>`,
    'documentation-shell.js': await buildDocumentationShell(),
  }

  await addDocumentationPlaygrounds(files)
  await buildDocumentationEditor(files)
  await openExport(page, baseURL, files)

  await page.getByRole('link', { name: 'Change the destination' }).click()

  const playground = page.getByRole('dialog', { name: 'UI Builder playground' })
  const workspace = playground.frameLocator('iframe[title="Builder workspace"]')
  const close = playground.getByRole('button', { name: 'Close editor' })
  const properties = workspace.getByRole('region', { name: 'Properties', exact: true })
  const destination = properties.getByRole('combobox', { name: 'Destination', exact: true })

  await expect(destination).toBeFocused()
  await expect(destination).toHaveAttribute('data-guide-highlight', 'true')
  await expect(destination).toHaveValue('work')
  await expect(properties.getByRole('button', { name: 'Actions' })).toHaveAttribute(
    'aria-pressed',
    'true',
  )

  await close.click()
  await page.setViewportSize({ width: 390, height: 844 })
  await page.getByRole('link', { name: 'Wrap long lines' }).click()
  const wrap = properties.getByRole('checkbox', { name: 'Wrap long lines' })
  await expect(wrap).toBeFocused()
  await expect(wrap).toBeInViewport()
  await expect(wrap).not.toBeChecked()

  await close.click()
  await page.getByRole('link', { name: 'Save project JSON' }).click()

  const save = workspace.getByRole('button', { name: 'Save project JSON', exact: true })
  await expect(save).toBeFocused()
  await expect(save).toHaveAttribute('data-guide-highlight', 'true')
  await expect(workspace.getByRole('button', { name: 'Undo', exact: true })).toHaveAttribute(
    'aria-disabled',
    'true',
  )
})

test('the export walkthrough can reopen the dialog and download the prepared site', async ({
  page,
  baseURL,
}) => {
  const files = {
    'index.html':
      '<!doctype html><html><head></head><body><section data-anchor="example-export"></section></body></html>',
  }

  await addDocumentationPlaygrounds(files)
  await buildDocumentationEditor(files)
  await openExport(page, baseURL, files)
  await page.getByRole('button', { name: 'Try in Builder' }).click()

  const playground = page.getByRole('dialog', { name: 'UI Builder playground' })
  const workspace = playground.frameLocator('iframe[title="Builder workspace"]')
  const next = playground.getByRole('button', { name: 'Next', exact: true })
  const dialog = workspace.getByRole('dialog', { name: 'Export project' })

  await workspace.getByRole('button', { name: 'Preview', exact: true }).click()
  const website = workspace.frameLocator('iframe[title="Website preview"]')
  const disclosure = website.getByText('What belongs to this container?', { exact: true })
  await disclosure.click()

  await next.click()
  await expect(dialog.getByRole('heading', { name: 'Project checks' })).toBeFocused()
  await dialog.getByRole('button', { name: 'Close', exact: true }).click()

  await next.click()
  const prepare = dialog.getByRole('button', { name: 'Prepare export' })
  await expect(prepare).toBeFocused()

  await next.click()
  await expect(playground.getByRole('button', { name: 'Done', exact: true })).toBeVisible()
  await expect(prepare).toBeFocused()
  await playground.getByRole('button', { name: 'Back', exact: true }).click()
  await prepare.click()

  const downloadButton = dialog.getByRole('button', { name: 'Download ZIP' })
  await expect(downloadButton).toBeEnabled()
  await downloadButton.press('Escape')
  await expect(dialog).toBeHidden()

  await next.click()
  await expect(downloadButton).toBeFocused()
  const [download] = await Promise.all([page.waitForEvent('download'), downloadButton.click()])

  const archive = unzipSync(await readFile(await download.path()))
  expect(strFromU8(archive['index.html'])).toContain('What belongs to this container?')
  await expect(dialog).toBeHidden()
})
