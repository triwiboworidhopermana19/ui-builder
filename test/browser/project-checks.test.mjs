import { expect, test } from '../helpers/browser-coverage.mjs'
import { createProject } from '@ui-builder/project-preset'
import { importProject } from '../helpers/project-files.mjs'

test('fixes a shared page destination from Project checks and keeps its arrival filter', async ({
  page,
}) => {
  const shared = {
    type: 'container',
    id: 'shared-nav',
    name: 'Shared navigation',
    props: { text: '', layout: 'inline', landmark: 'nav' },
    children: [
      {
        type: 'button',
        id: 'orders-link',
        props: {
          text: 'Orders',
          action: {
            kind: 'page',
            target: 'removed-page',
            filter: { target: 'orders-table', key: 'search', value: 'To pack' },
          },
        },
      },
    ],
  }

  const project = createProject({ version: 1, nodes: [shared] })
  project.sharedSections.push(shared)
  project.pages.push({
    version: 1,
    id: 'orders',
    name: 'Orders',
    slug: 'orders',
    nodes: [
      shared,
      {
        type: 'container',
        id: 'orders-table',
        props: { text: '', layout: 'tablePanel' },
        children: [
          { type: 'tableSearch', id: 'orders-search', props: { text: 'Search orders' } },
          { type: 'heading', id: 'orders-heading', props: { text: 'Orders' } },
        ],
      },
    ],
  })

  await page.goto('/')
  await importProject(page, project)
  const openExport = () => page.getByRole('button', { name: 'Export', exact: true }).click()
  const dialog = page.getByRole('dialog', { name: 'Export project' })
  const checks = dialog.getByRole('region', { name: 'Project checks' })
  const fix = checks.getByRole('button', { name: 'Fix destination for Orders on Home' })

  await openExport()

  await expect(checks).toContainText('4 warnings')

  const banner = page.getByText(/This project has 4 unresolved navigation targets/)

  await expect(banner).toBeVisible()

  await fix.click({ timeout: 3000 })
  const destination = checks.getByRole('combobox', { name: 'Destination', exact: true })

  await expect(destination).toBeFocused()

  await destination.selectOption('orders')
  await checks.getByRole('button', { name: 'Save destination', exact: true }).click()

  await expect(dialog).toBeVisible()
  await expect(checks).toContainText('Destination updated.')
  await expect(checks).toContainText('No issues found.')
  await expect(banner).toBeHidden()

  await dialog.getByRole('button', { name: 'Close', exact: true }).click()
  await page.getByRole('button', { name: 'Undo', exact: true }).click()
  await openExport()

  await expect(checks).toContainText('4 warnings')
  await expect(banner).toBeVisible()

  await dialog.getByRole('button', { name: 'Close', exact: true }).click()
  await page.getByRole('button', { name: 'Redo', exact: true }).click()
  await page.getByRole('button', { name: 'Editor preview', exact: true }).click()
  const preview = page.frameLocator('iframe[title="Page preview"]')
  await preview.getByRole('link', { name: 'Orders', exact: true }).click()

  await expect(page).toHaveURL(/previewPage=orders.*filterValue=To\+pack/)
  await expect(preview.getByRole('searchbox', { name: 'Search orders' })).toHaveValue('To pack')
  await expect(preview.getByRole('heading', { name: 'Orders', exact: true })).toBeVisible()
})

test('export checks flag page issues and open the editor at their location', async ({ page }) => {
  const project = createProject({
    version: 1,
    nodes: [
      {
        id: 'browse',
        type: 'button',
        props: { text: 'Browse products', action: { kind: 'page', target: 'removed' } },
      },
    ],
  })
  project.pages.push(
    {
      version: 1,
      id: 'catalog',
      name: 'Catalog',
      slug: 'catalog',
      nodes: [
        {
          id: 'catalog-photo',
          type: 'image',
          name: 'Catalog photo',
          props: { text: 'Product photo', imageSource: '/missing-catalog-photo.webp' },
        },
      ],
    },
    { version: 1, id: 'draft', name: 'Draft', slug: 'draft', nodes: [] },
  )
  await page.goto('/')
  await importProject(page, project)

  const openExport = () => page.getByRole('button', { name: 'Export', exact: true }).click()
  const dialog = page.getByRole('dialog', { name: 'Export project' })
  const checks = dialog.getByRole('region', { name: 'Project checks' })
  const properties = page.getByRole('region', { name: 'Properties' })
  const pagePicker = page.getByRole('combobox', { name: 'Page', exact: true })
  await openExport()

  await expect(checks).toBeVisible({ timeout: 1500 })
  await expect(checks).toContainText('3 warnings')
  await expect(checks).toContainText('Broken navigation')
  await expect(checks).toContainText('Missing image')
  await expect(checks).toContainText('Empty page')
  await expect(dialog.getByRole('button', { name: 'Prepare export' })).toBeEnabled()

  await checks.getByRole('button', { name: 'Go to Browse products on Home' }).click()

  await expect(dialog).toBeHidden()
  await expect(properties.getByRole('button', { name: 'Actions' })).toHaveAttribute(
    'aria-pressed',
    'true',
  )

  await properties.getByRole('combobox', { name: 'Destination' }).selectOption('catalog')

  await openExport()

  await expect(checks).toContainText('2 warnings')

  await checks.getByRole('button', { name: 'Go to Catalog photo on Catalog' }).click()

  await expect(pagePicker).toHaveValue('catalog')
  await expect(
    page.locator('[data-layer-row="catalog-photo"] > button[aria-pressed="true"]'),
  ).toBeVisible()

  const imageUrl = properties.getByRole('textbox', { name: 'Image URL' })
  await imageUrl.fill('/library/coastal-trail.webp')
  await imageUrl.press('Tab')

  await openExport()

  await expect(checks).toContainText('1 warning')

  await checks.getByRole('button', { name: 'Go to Draft' }).click()

  await expect(pagePicker).toHaveValue('draft')
})
