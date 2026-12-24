import { expect, test } from '../helpers/browser-coverage.mjs'
import { createProject, serializeProject } from '@ui-builder/project-preset'
import { createReusableInstance } from '@ui-builder/core/reusableComponents'
import { importJson } from '../helpers/project-files.mjs'

const savedDashboard = {
  id: 'saved-dashboard',
  type: 'dashboard',
  props: {
    text: 'Fieldwork Analytics',
    description: 'Historic site traffic and orders',
    dataRows: [
      '2026-05-01 | Email | 80 | 4',
      '2026-05-30 | Organic search | 120 | 6',
      '2026-06-01 | Direct | 200 | 10',
    ].join('\n'),
    chartKind: 'bar',
  },
}

async function openPreview(page, json) {
  await page.goto('/')
  await importJson(page, json, 'saved-dashboard.json')
  await page.getByRole('button', { name: 'Editor preview', exact: true }).click()

  return page.frameLocator('iframe[title="Page preview"]')
}

test('a saved standalone dashboard imports as editable dashboard layers', async ({ page }) => {
  const layout = { version: 1, nodes: [savedDashboard] }
  const preview = await openPreview(page, JSON.stringify(layout))

  await expect(preview.locator('.dashboard-shell')).toBeVisible()
  await expect(preview.getByText('Fieldwork Analytics', { exact: true }).first()).toBeVisible()
  await expect(preview.getByText('Historic site traffic and orders')).toBeVisible()
  await expect(preview.getByRole('cell', { name: 'Email' })).toBeVisible()
})

test('a saved reusable dashboard keeps its views, date range, and channel search', async ({
  page,
}) => {
  const component = { id: 'saved-report', name: 'Saved report', root: savedDashboard }
  const instance = createReusableInstance(component, () => 'dashboard-instance')
  const project = createProject({ version: 1, nodes: [instance] })
  project.reusableComponents.push(component)
  const preview = await openPreview(page, serializeProject(project))

  const dashboard = preview.getByRole('region', { name: 'Store dashboard' })
  const channels = dashboard.getByRole('region', { name: 'Channel performance' })
  const search = channels.getByRole('searchbox', { name: 'Search channels' })

  await expect(dashboard.getByRole('heading', { name: 'Overview' })).toBeVisible()
  await expect(channels.getByRole('cell', { name: 'Email' })).toBeVisible()

  await dashboard.getByLabel('Date range').selectOption('7')

  await expect(channels.getByRole('cell', { name: 'Email' })).toHaveCount(0)

  await dashboard.getByRole('button', { name: 'Traffic', exact: true }).click()

  await expect(channels.getByRole('columnheader', { name: 'Traffic share %' })).toBeVisible()

  await search.fill('direct')

  await expect(channels.getByRole('cell', { name: 'Direct' })).toBeVisible()
  await expect(channels.getByRole('cell', { name: 'Organic search' })).toHaveCount(0)

  await page.getByRole('button', { name: 'Mobile', exact: true }).click()
  const openNavigation = dashboard.getByRole('button', { name: 'Open dashboard navigation' })
  const navigation = dashboard.getByRole('dialog', { name: 'Dashboard navigation' })
  await openNavigation.click()

  // Wait until the drawer stops sliding before clicking a view inside it.
  await expect(navigation).toHaveCSS('transform', 'none')
  await navigation.getByRole('button', { name: 'Orders', exact: true }).click()

  await expect(navigation).toBeHidden()
  await expect(openNavigation).toBeFocused()
  await expect(dashboard.getByRole('heading', { name: 'Orders', exact: true })).toBeVisible()
  await expect(dashboard.getByRole('figure', { name: 'Orders over time' })).toBeVisible()
  await expect(channels.getByRole('columnheader', { name: 'Orders' })).toBeVisible()
  await expect(search).toBeEmpty()
  await expect(channels.getByRole('cell', { name: 'Organic search' })).toBeVisible()
  await expect(channels.getByRole('cell', { name: 'Email' })).toHaveCount(0)
})
