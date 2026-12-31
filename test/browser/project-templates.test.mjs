import { readFile } from 'node:fs/promises'
import { expect, test } from '../helpers/browser-coverage.mjs'
import { downloadProjectJson, downloadWebExport, importJson } from '../helpers/project-files.mjs'
import { buildVueAssets, openExport } from '../helpers/web-export.mjs'

test('Library templates assemble editable pages and can be undone', async ({ page }) => {
  await page.goto('/')
  const library = page.getByRole('region', { name: 'Library', exact: true })
  await library.getByRole('button', { name: 'Template', exact: true }).click({ timeout: 3500 })
  const cards = library.getByRole('button', { name: /^Use .+ template$/ })
  await expect(cards).toHaveCount(5)
  for (const label of [
    'E-commerce',
    'Admin dashboard',
    'Landing Page',
    'Company Profile',
    'Wedding SPA',
  ]) {
    await expect(
      library.getByRole('button', { name: `Use ${label} template`, exact: true }),
    ).toBeVisible()
  }

  await library.getByRole('button', { name: 'Use E-commerce template', exact: true }).click()
  const pages = page.getByRole('region', { name: 'Pages' }).getByRole('combobox', { name: 'Page' })
  const storefrontPages = [
    'Pasar Sela',
    'Semua produk',
    'Promo',
    'Bantuan',
    'Keranjang',
    'Checkout',
  ]
  await expect(pages.locator('option')).toHaveText(storefrontPages)
  const canvas = page.frameLocator('iframe[title="Page canvas"]')
  await expect(
    canvas.getByRole('heading', { name: 'Rona Wireless Headphones', exact: true }).first(),
  ).toBeVisible()
  const campaign = canvas.locator('img[src*="campaign-blue"]').first()
  await campaign.scrollIntoViewIfNeeded()
  await expect.poll(() => campaign.evaluate((image) => image.naturalWidth)).toBeGreaterThan(0)

  await page.getByRole('button', { name: 'Library', exact: true }).click()
  await library.getByRole('button', { name: 'Use Landing Page template', exact: true }).click()
  const confirm = page.getByRole('dialog', { name: 'Use Landing Page template?' })
  await confirm.getByRole('button', { name: 'Cancel', exact: true }).click()
  await expect(pages.locator('option')).toHaveText(storefrontPages)
  await library.getByRole('button', { name: 'Use Landing Page template', exact: true }).click()
  await confirm.getByRole('button', { name: 'Use template', exact: true }).click()
  await expect(
    canvas.getByRole('heading', { name: 'Plan the work. See it through.' }),
  ).toBeVisible()
  await page.getByRole('button', { name: 'Undo', exact: true }).click()
  await expect(pages.locator('option')).toHaveText(storefrontPages)
})

for (const [label, heading, photo] of [
  ['Admin dashboard', 'Store overview'],
  [
    'Company Profile',
    'Sagara Studio',
    'A designer at a worktable with color proofs in the Sagara studio',
  ],
]) {
  test(`${label} opens with its editable blocks`, async ({ page }) => {
    await page.goto('/')
    const library = page.getByRole('region', { name: 'Library', exact: true })
    await library.getByRole('button', { name: 'Template', exact: true }).click()
    await library.getByRole('button', { name: `Use ${label} template`, exact: true }).click()
    const canvas = page.frameLocator('iframe[title="Page canvas"]')
    await expect(canvas.getByRole('heading', { name: heading, exact: true })).toBeVisible()
    if (photo) {
      const image = canvas.getByRole('img', { name: photo, exact: true })
      await image.scrollIntoViewIfNeeded()
      await expect.poll(() => image.evaluate((element) => element.naturalWidth)).toBeGreaterThan(0)
      await expect(canvas.getByRole('heading', { name: 'Kopi Rona', exact: true })).toBeAttached()
      await expect(canvas.getByRole('heading', { name: 'Ruang Atlas', exact: true })).toBeAttached()
    }
  })
}

for (const template of ['Company Profile', 'Admin dashboard']) {
  test(`mobile ${template} template uses the available width`, async ({ page }) => {
    await page.goto('/')
    const library = page.getByRole('region', { name: 'Library', exact: true })
    await library.getByRole('button', { name: 'Template', exact: true }).click()
    await library.getByRole('button', { name: `Use ${template} template`, exact: true }).click()
    await page.getByRole('button', { name: 'Mobile', exact: true }).click()

    for (const [mode, title] of [
      [null, 'Page canvas'],
      ['Editor preview', 'Page preview'],
      ['Preview', 'Website preview'],
    ]) {
      if (mode) {
        await page.getByRole('button', { name: mode, exact: true }).click()
      }
      const frame = page.frameLocator(`iframe[title="${title}"]`)

      if (template === 'Company Profile') {
        const hero = frame.getByRole('img', { name: /designer at a worktable/ })
        const field = frame.getByRole('textbox', { name: 'Name', exact: true })
        const work = frame.getByText('View selected work', { exact: true })
        for (const [layer, minRatio] of [
          [hero, 0.88],
          [field, 0.82],
          [work, 0.88],
        ]) {
          await expect
            .poll(() =>
              layer.evaluate(
                (element) =>
                  element.getBoundingClientRect().width /
                  element.ownerDocument.defaultView.innerWidth,
              ),
            )
            .toBeGreaterThan(minRatio)
        }
      } else {
        const metrics = frame.locator(
          '[data-anchor="fieldwork-overview-metrics"], [data-section-anchor="fieldwork-overview-metrics"] .dashboard-card-grid',
        )
        await expect
          .poll(() =>
            metrics.evaluate((element) => {
              const [first, second, third] = Array.from(element.children, (card) =>
                card.getBoundingClientRect(),
              )
              const document = element.ownerDocument
              const width = document.defaultView.innerWidth

              return (
                first.y === second.y &&
                third.y > first.y &&
                third.width / width > 0.85 &&
                document.documentElement.scrollWidth === width
              )
            }),
          )
          .toBe(true)
      }

      if (mode) {
        await page.getByRole('button', { name: 'Back to editor', exact: true }).click()
      }
    }
  })
}

test('Landing Page keeps mobile hero, product tour, and form gutters compact', async ({
  page,
  context,
  baseURL,
}, testInfo) => {
  await page.goto('/')
  const library = page.getByRole('region', { name: 'Library', exact: true })
  await library.getByRole('button', { name: 'Template', exact: true }).click()
  await library.getByRole('button', { name: 'Use Landing Page template', exact: true }).click()
  await page.getByRole('button', { name: 'Mobile', exact: true }).click()

  async function expectCompactLanding(view) {
    for (const [layer, inset] of [
      [view.getByRole('heading', { name: 'Plan the work. See it through.' }), 22],
      [view.getByRole('heading', { name: 'Walk through a release' }), 22],
      [view.getByRole('heading', { name: 'Run the launch in one place.' }), 22],
      [view.getByRole('heading', { name: 'Before you start' }), 22],
      [view.getByRole('textbox', { name: 'Name', exact: true }), 33],
    ]) {
      await expect
        .poll(() =>
          layer.evaluate((element) => {
            const bounds = element.getBoundingClientRect()
            const width = element.ownerDocument.defaultView.innerWidth
            return Math.max(bounds.left, width - bounds.right)
          }),
        )
        .toBeLessThanOrEqual(inset)
    }
  }

  await expectCompactLanding(page.frameLocator('iframe[title="Page canvas"]'))
  for (const [mode, title] of [
    ['Editor preview', 'Page preview'],
    ['Preview', 'Website preview'],
  ]) {
    await page.getByRole('button', { name: mode, exact: true }).click()
    await expectCompactLanding(page.frameLocator(`iframe[title="${title}"]`))
    await page.getByRole('button', { name: 'Back to editor', exact: true }).click()
  }

  const html = await downloadWebExport(page, /HTML website/)
  const vue = await downloadWebExport(page, /Vue source/)
  const vueSite = await buildVueAssets(vue, testInfo.outputPath('landing-mobile-vue'))
  for (const files of [html, vueSite]) {
    const output = await context.newPage()
    await output.setViewportSize({ width: 390, height: 844 })
    await openExport(output, baseURL, files)
    await expectCompactLanding(output)
    await output.setViewportSize({ width: 320, height: 760 })
    await expectCompactLanding(output)
    await output.close()
  }
})

for (const template of ['Company Profile', 'Landing Page']) {
  test(`${template} inquiry fields stack at tablet width across renderers`, async ({
    page,
    context,
    baseURL,
  }, testInfo) => {
    await page.goto('/')
    const library = page.getByRole('region', { name: 'Library', exact: true })
    await library.getByRole('button', { name: 'Template', exact: true }).click()
    await library.getByRole('button', { name: `Use ${template} template`, exact: true }).click()
    await page.getByRole('button', { name: 'Tablet', exact: true }).click()

    async function expectSpaciousForm(surface, viewport = 768) {
      const name = surface.getByRole('textbox', { name: 'Name', exact: true })
      await expect
        .poll(() =>
          name.evaluate((field, expectedWidth) => {
            const form = field.closest('form')
            const [first, second, message, submit] = Array.from(
              form.querySelectorAll('input, textarea, button'),
              (control) => control.getBoundingClientRect(),
            )
            const width = field.ownerDocument.defaultView.innerWidth
            return (
              width === expectedWidth &&
              first.width >= width * 0.78 &&
              first.height >= 44 &&
              first.bottom < second.top &&
              second.bottom < message.top &&
              Math.abs(message.height - 116) < 1 &&
              Math.abs(first.width - message.width) < 1 &&
              submit.height <= 50
            )
          }, viewport),
        )
        .toBe(true)
    }

    await expectSpaciousForm(page.frameLocator('iframe[title="Page canvas"]'))
    for (const [mode, title] of [
      ['Editor preview', 'Page preview'],
      ['Preview', 'Website preview'],
    ]) {
      await page.getByRole('button', { name: mode, exact: true }).click()
      await expectSpaciousForm(page.frameLocator(`iframe[title="${title}"]`))
      await page.getByRole('button', { name: 'Back to editor', exact: true }).click()
    }

    const html = await downloadWebExport(page, /HTML website/)
    const vue = await downloadWebExport(page, /Vue source/)
    const vueSite = await buildVueAssets(vue, testInfo.outputPath('tablet-inquiry-vue'))
    for (const files of [html, vueSite]) {
      const output = await context.newPage()
      await output.setViewportSize({ width: 768, height: 1024 })
      await openExport(output, baseURL, files)
      await expectSpaciousForm(output)
      await output.setViewportSize({ width: 1024, height: 768 })
      await expectSpaciousForm(output, 1024)
      await output.close()
    }
  })
}

test('target progress can be edited and reopened as a saved Builder project', async ({ page }) => {
  await page.goto('/')
  const library = page.getByRole('region', { name: 'Library', exact: true })
  await library.getByRole('button', { name: 'Elements', exact: true }).click()
  await library.getByRole('searchbox', { name: 'Search library' }).fill('Target progress')
  await library.getByRole('button', { name: 'Add Target progress', exact: true }).click()
  const properties = page.getByRole('region', { name: 'Properties', exact: true })
  const canvas = page.frameLocator('iframe[title="Page canvas"]')
  const meter = canvas.getByRole('meter', { name: 'Order target' })
  await properties.getByRole('textbox', { name: 'Target value' }).fill('400')
  await properties.getByRole('textbox', { name: 'Manual actual value' }).fill('200')
  await expect(meter).toHaveAttribute('value', '0.5')
  const download = await downloadProjectJson(page)
  await importJson(page, await readFile(await download.path()))
  await expect(meter).toHaveAttribute('value', '0.5')
})

test('the dashboard navigation stays visible while the report scrolls', async ({
  page,
  context,
  baseURL,
}, testInfo) => {
  await page.goto('/')
  const library = page.getByRole('region', { name: 'Library', exact: true })
  await library.getByRole('button', { name: 'Template', exact: true }).click()
  await library.getByRole('button', { name: 'Use Admin dashboard template', exact: true }).click()
  await page.getByRole('button', { name: 'Editor preview', exact: true }).click()
  const preview = page.frameLocator('iframe[title="Page preview"]')
  await expect(preview.getByRole('combobox', { name: 'Date range' })).toHaveValue('14')
  await expect(preview.getByRole('button', { name: 'Search reports' })).toBeVisible()
  const goal = preview.getByRole('meter', { name: 'Order target' })
  await expect(goal).toBeVisible()
  const initialProgress = await goal.getAttribute('value')
  expect(Number(initialProgress)).toBeGreaterThan(0)
  const overview = preview.locator('[data-dashboard-report-view="Overview"]')
  await expect(overview.getByRole('heading', { name: 'Inventory watchlist' })).toBeVisible()
  await preview.getByRole('combobox', { name: 'Date range' }).selectOption('7')
  await expect(goal).not.toHaveAttribute('value', initialProgress ?? '')
  await preview.getByRole('combobox', { name: 'Date range' }).selectOption('14')
  await preview.getByRole('button', { name: 'Traffic', exact: true }).click()
  await expect(preview.getByRole('heading', { name: 'Traffic', exact: true })).toBeVisible()
  await expect(preview.getByRole('heading', { name: 'Store overview', exact: true })).toBeHidden()
  await page.getByRole('button', { name: 'Back to editor', exact: true }).click()
  const html = await downloadWebExport(page, /HTML website/)
  const vue = await downloadWebExport(page, /Vue source/)
  const vueSite = await buildVueAssets(vue, testInfo.outputPath('dashboard-vue'))

  for (const files of [html, vueSite]) {
    const output = await context.newPage()
    await output.setViewportSize({ width: 1400, height: 760 })
    await openExport(output, baseURL, files)

    const sidebar = output.locator('[data-admin-sidebar]')
    const rail = sidebar.locator('.export-dashboard-rail')
    await expect(rail).toHaveCSS('position', 'sticky')
    const dashboard = output.locator('[data-dashboard]')
    await expect
      .poll(async () => {
        const [shell, bar] = await Promise.all([dashboard.boundingBox(), sidebar.boundingBox()])
        return Math.abs(shell.height - bar.height)
      })
      .toBeLessThanOrEqual(2)
    const dateRange = output.getByRole('combobox', { name: 'Date range' })
    await expect(dateRange).toHaveValue('14')
    const exportGoal = output.getByRole('meter', { name: 'Order target' })
    await expect(exportGoal).toBeVisible()
    const exportProgress = await exportGoal.getAttribute('value')
    const orders = output.getByRole('heading', { name: 'Sample recent orders', exact: true })
    await expect(orders.filter({ visible: true })).toHaveCount(1)
    const comparison = output.locator(
      '[data-dashboard-report-view="Overview"] [data-metric-comparison="orders"]',
    )
    await expect(comparison).toHaveText(/vs previous period/)
    await dateRange.selectOption('all')
    await expect(comparison).toHaveText('No comparable period')
    await expect(exportGoal).not.toHaveAttribute('value', exportProgress ?? '')
    await output.evaluate(() => globalThis.scrollTo(0, 320))
    await expect
      .poll(() => rail.evaluate((node) => node.getBoundingClientRect().top))
      .toBeCloseTo(0)
    await sidebar.getByRole('button', { name: 'Orders', exact: true }).click()
    await expect(output.getByRole('heading', { name: 'Store overview', exact: true })).toBeHidden()
    await expect(orders.filter({ visible: true })).toHaveCount(1)

    await output.setViewportSize({ width: 390, height: 760 })
    await output.evaluate(() => globalThis.scrollTo(0, 240))
    const openMenu = output.getByRole('button', { name: 'Open dashboard navigation' })
    await expect(openMenu).toBeInViewport()
    await openMenu.click()
    const drawer = output.getByRole('dialog', { name: 'Dashboard navigation' })
    await expect(drawer).toBeVisible()
    await drawer.getByRole('button', { name: 'Traffic', exact: true }).click()
    await expect(drawer).toBeHidden()
    await expect(output.getByRole('heading', { name: 'Traffic', exact: true })).toBeVisible()
    await expect(dateRange).toBeInViewport()
    await expect(orders.filter({ visible: true })).toHaveCount(0)
    await output.setViewportSize({ width: 320, height: 760 })
    await output.getByRole('button', { name: 'Search reports' }).click()
    const search = output.getByRole('searchbox', { name: 'Filter reports' })
    await search.fill('over')
    const panel = output.getByRole('dialog', { name: 'Search reports' })
    await expect(panel.getByRole('button', { name: 'Traffic' })).toBeHidden()
    await panel.getByRole('button', { name: 'Overview' }).click()
    await expect(panel).toBeHidden()
    await expect(
      output.getByRole('heading', { name: 'Store overview', exact: true }),
    ).toBeInViewport()
    await exportGoal.scrollIntoViewIfNeeded()
    await expect(exportGoal).toBeInViewport()
    expect(await output.evaluate(() => globalThis.document.documentElement.scrollWidth)).toBe(320)
    await output.getByRole('button', { name: 'Workspace activity' }).click()
    await output.getByRole('button', { name: 'Review orders and inventory' }).click()
    await expect(output.getByRole('heading', { name: 'Orders', exact: true })).toBeVisible()
    await output.getByRole('button', { name: 'Workspace account' }).click()
    const account = output.getByRole('dialog', { name: 'Workspace account' })
    await expect(account.getByRole('heading', { name: 'Store team' })).toBeVisible()
    await account.getByRole('button', { name: 'Back to overview' }).press('Escape')
    await expect(account).toBeHidden()
    await output.close()
  }
})

for (const label of ['Landing Page', 'Company Profile']) {
  test(`${label} exports its interactive sections on mobile`, async ({
    page,
    context,
    baseURL,
  }) => {
    await page.goto('/')
    const library = page.getByRole('region', { name: 'Library', exact: true })
    await library.getByRole('button', { name: 'Template', exact: true }).click()
    await library.getByRole('button', { name: `Use ${label} template`, exact: true }).click()
    const files = await downloadWebExport(page, /HTML website/)
    const output = await context.newPage()
    await output.setViewportSize({ width: 390, height: 760 })
    await openExport(output, baseURL, files)

    if (label === 'Landing Page') {
      const tour = output.getByRole('region', { name: 'Release walkthrough' })
      await tour.getByRole('button', { name: 'Next slide' }).click()
      await expect(tour.getByRole('heading', { name: 'Review the handoff' })).toBeInViewport()
    } else {
      await output.getByText('The brief', { exact: true }).first().click()
      await expect(output.getByText(/roaster wanted customers/)).toBeVisible()
      await output.getByText('Hand over the system', { exact: true }).click()
      await expect(output.getByText(/Deliver the source files/)).toBeVisible()
    }
  })
}

test('Wedding SPA opens its editable doors and plays music in preview and both exports', async ({
  page,
  context,
  baseURL,
}, testInfo) => {
  await page.goto('/')
  const library = page.getByRole('region', { name: 'Library', exact: true })
  await library.getByRole('button', { name: 'Template', exact: true }).click()
  await library.getByRole('button', { name: 'Use Wedding SPA template', exact: true }).click()
  const canvas = page.frameLocator('iframe[title="Page canvas"]')
  await expect(canvas.getByRole('heading', { name: 'Laras & Reza', exact: true })).toBeVisible()
  const layers = page.getByRole('region', { name: 'Layers', exact: true })
  await layers.getByRole('button', { name: 'Expand Sampul undangan', exact: true }).click()
  await layers.getByRole('button', { name: /^Wedding entrance/ }).click()
  const properties = page.getByRole('region', { name: 'Properties', exact: true })
  const motion = properties.getByRole('combobox', { name: 'Door animation', exact: true })
  await expect(motion).toHaveValue('cinematic')
  await motion.selectOption('quick')
  await expect(
    properties.getByRole('checkbox', { name: 'Animate sections on scroll' }),
  ).toBeChecked()

  await page.getByRole('button', { name: 'Preview', exact: true }).click()
  const preview = page.frameLocator('iframe[title="Website preview"]')

  async function checkInvitation(view, reducedMotion = false) {
    await expect(view.getByRole('heading', { name: 'Akad & resepsi', exact: true })).toBeAttached()
    const open = view.getByRole('link', { name: 'Buka undangan', exact: true })
    const entrance = view.locator('.wedding-entrance')
    const leftDoor = entrance.locator('.wedding-door-left')
    await expect(entrance).toHaveAttribute('data-wedding-state', 'closed')
    await expect(entrance).toHaveAttribute('data-wedding-motion', 'quick')
    await expect(leftDoor).toHaveCSS('transform', 'none')
    await expect(open).toHaveAttribute('href', '#wedding-salam')
    await open.press('Enter')
    if (!reducedMotion) {
      await expect(entrance).toHaveAttribute('data-wedding-state', 'opening')
    }
    await expect(entrance).toHaveAttribute('data-wedding-state', 'open')
    await expect(
      view.locator('[data-anchor="wedding-salam"], [data-section-anchor="wedding-salam"]'),
    ).toBeFocused()
    const audio = view.locator('audio[aria-label="Musik pengiring"]')
    await expect(audio).toHaveAttribute('src', /^data:audio\/mpeg;base64,/)
    expect(
      await audio.evaluate(async (element) => {
        await element.play()
        const playing = !element.paused && element.duration > 20
        element.pause()
        return playing
      }),
    ).toBe(true)
  }

  await checkInvitation(preview)
  await page.getByRole('button', { name: 'Back to editor', exact: true }).click()

  const html = await downloadWebExport(page, /HTML website/)
  const vue = await downloadWebExport(page, /Vue source/)
  const vueSite = await buildVueAssets(vue, testInfo.outputPath('wedding-vue'))

  for (const files of [html, vueSite]) {
    const output = await context.newPage()
    await output.setViewportSize({ width: 390, height: 844 })
    await openExport(output, baseURL, files)
    await checkInvitation(output)
    const portrait = output.getByRole('img', {
      name: 'Ilustrasi gerbang pendopo Jawa dan bunga melati di bawah cahaya bulan',
      exact: true,
    })
    await portrait.scrollIntoViewIfNeeded()
    await expect.poll(() => portrait.evaluate((image) => image.naturalWidth)).toBeGreaterThan(0)
    const photo = output.getByRole('img', {
      name: 'Ilustrasi dua cincin emas dikelilingi bunga melati',
      exact: true,
    })
    await photo.scrollIntoViewIfNeeded()
    await expect.poll(() => photo.evaluate((image) => image.naturalWidth)).toBeGreaterThan(0)
    const gallery = output.getByRole('img', {
      name: 'Ilustrasi pendopo resepsi dengan lentera dan bunga melati',
      exact: true,
    })
    const carousel = output.getByRole('region', { name: 'Galeri ilustrasi pernikahan' })
    await carousel.getByRole('button', { name: 'Next slide' }).click()
    await expect(carousel.getByRole('button', { name: 'Previous slide' })).toBeEnabled()
    await gallery.scrollIntoViewIfNeeded()
    await expect.poll(() => gallery.evaluate((image) => image.naturalWidth)).toBeGreaterThan(0)
    await output.emulateMedia({ reducedMotion: 'reduce' })
    await output.reload()
    await checkInvitation(output, true)
    await expect(output.locator('.wedding-scene-enter')).toHaveCount(0)
    await output.close()
  }
})
