import { expect, test } from '../helpers/browser-coverage.mjs'
import { readFile } from 'node:fs/promises'
import { downloadProjectJson, importJson } from '../helpers/project-files.mjs'

const editorProject = {
  version: 2,
  homePageId: 'home',
  application: { obsolete: true },
  pages: [
    {
      version: 1,
      id: 'home',
      name: 'Home',
      slug: 'home',
      nodes: [
        {
          id: 'loading-card',
          name: 'Loading card',
          type: 'container',
          props: { text: '' },
          children: [
            { id: 'title', type: 'heading', props: { text: 'Card title' } },
            {
              id: 'nested',
              type: 'container',
              props: { text: '', skeleton: true },
              children: [{ id: 'link', type: 'button', props: { text: 'Open card' } }],
            },
          ],
        },
      ],
    },
  ],
}

test('any container can show a saved loading state', async ({ page }) => {
  await page.goto('/')
  await importJson(page, JSON.stringify(editorProject))

  await expect(page.getByRole('alert')).toContainText('backend configuration')

  await page.getByRole('button', { name: 'Layers', exact: true }).click()
  await page.getByRole('button', { name: /^Loading card Container/ }).click()
  await page.getByRole('button', { name: 'Design', exact: true }).click()
  await page.getByText('Container settings', { exact: true }).click()
  await page.getByRole('checkbox', { name: 'Skeleton loader' }).check()

  await page.getByRole('button', { name: 'Undo', exact: true }).click()

  await expect(page.getByRole('checkbox', { name: 'Skeleton loader' })).not.toBeChecked()

  await page.getByRole('button', { name: 'Redo', exact: true }).click()

  await expect(page.getByRole('checkbox', { name: 'Skeleton loader' })).toBeChecked()

  const saved = await downloadProjectJson(page)
  const document = JSON.parse(await readFile(await saved.path(), 'utf8'))

  expect(document.application).toBeUndefined()
  expect(document.pages[0].nodes[0].props.skeleton).toBe(true)

  await importJson(page, JSON.stringify(document))
  await page.getByRole('button', { name: 'Editor preview', exact: true }).click()
  const frame = page.frameLocator('iframe[title="Page preview"]')

  await expect(frame.getByRole('heading', { name: 'Card title' })).toBeVisible()

  const container = frame.locator('[data-skeleton]').first()
  const normalBox = await container.boundingBox()
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.getByRole('checkbox', { name: 'Show loading states' }).check()

  await expect(container).toHaveAttribute('aria-busy', 'true')
  await expect(container.locator(':scope > [data-skeleton-overlay]')).toHaveCSS(
    'animation-name',
    'none',
  )
  await expect(container.locator('[data-skeleton-shape]')).toHaveCount(2)
  await expect(frame.locator('[data-skeleton-active]')).toHaveCount(1)
  await expect(frame.getByRole('heading', { name: 'Card title' })).toHaveCount(0)
  expect(await container.boundingBox()).toEqual(normalBox)

  await page.getByRole('checkbox', { name: 'Show loading states' }).uncheck()

  await expect(frame.getByRole('heading', { name: 'Card title' })).toBeVisible()
})

for (const device of ['Desktop', 'Mobile']) {
  test(`Pasar Sela supports loading states and demo checkout on ${device}`, async ({ page }) => {
    const project = await readFile(
      new URL('../../public/examples/pasar-sela.json', import.meta.url),
    )
    await page.goto('/')
    await importJson(page, project)
    await page.getByRole('button', { name: device, exact: true }).click()
    await page.getByRole('button', { name: 'Editor preview', exact: true }).click()
    const view = page.frameLocator('iframe[title="Page preview"]')
    const menu = view.getByRole('navigation').locator('details')
    const trigger = menu.locator('summary')

    await expect(trigger).toHaveText('Semua produk')

    await trigger.focus()
    await trigger.press('Enter')

    await expect(menu).toHaveAttribute('open', '')

    await trigger.press('Escape')

    await expect(menu).not.toHaveAttribute('open', '')
    await expect(trigger).toBeFocused()

    await trigger.click()
    await menu.getByRole('link', { name: 'Audio', exact: true }).click()

    await expect(page).toHaveURL(/previewPage=shop/)
    await expect(menu).not.toHaveAttribute('open', '')

    const catalog = view.locator('[data-layout="catalog"][data-skeleton]')

    await expect(catalog.getByRole('link', { name: /View details for/ })).toHaveCount(1)
    await expect(
      catalog.getByRole('link', { name: 'View details for Rona Wireless Headphones' }),
    ).toBeVisible()

    await page.getByRole('checkbox', { name: 'Show loading states' }).check()

    await expect(view.locator('[data-layout="catalog"][data-skeleton]')).toHaveAttribute(
      'aria-busy',
      'true',
    )

    await page.getByRole('checkbox', { name: 'Show loading states' }).uncheck()
    await view
      .getByRole('link', { name: /^View details for / })
      .first()
      .click()
    await view.getByRole('button', { name: 'Buy now', exact: true }).click()

    await expect(page).toHaveURL(/previewPage=checkout/)

    await view.getByLabel('Full name').fill('Demo Shopper')
    await view.getByLabel('Email', { exact: true }).fill('demo@example.com')
    await view.getByLabel('Street address').fill('12 Example Lane')
    await view.getByLabel('City').fill('Portland')
    await view.getByLabel('Postal code').fill('97201')
    await view.getByRole('button', { name: 'Place demo order' }).click()

    await expect(view.getByRole('heading', { name: 'Demo order placed' })).toBeVisible()
  })
}
