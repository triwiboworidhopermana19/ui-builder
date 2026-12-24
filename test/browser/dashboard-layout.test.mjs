import { expect, test } from '../helpers/browser-coverage.mjs'
import { createBlockNode } from '@ui-builder/project-preset/library'
import { createProject } from '@ui-builder/project-preset'
import { legacyStoreDashboard } from '@ui-builder/dashboard/storeDashboardTemplate'
import { importProject } from '../helpers/project-files.mjs'

async function importDashboard(page) {
  let id = 0
  const dashboard = createBlockNode(legacyStoreDashboard.root, () => `layer-${++id}`)
  dashboard.props.dashboardTheme = 'aurora'
  const [, content] = dashboard.children
  const metrics = content.children.find((layer) => layer.name === 'Key metrics')
  const charts = content.children.find((layer) => layer.name === 'Charts')
  dashboard.children.reverse()
  metrics.children.push(metrics.children.shift())
  charts.children.push(charts.children.shift())
  const project = createProject({ version: 1, nodes: [dashboard] })

  await page.goto('/')
  await importProject(page, project, 'dashboard.json')
}

test('dashboard keeps the sidebar rail and featured card widths after reordering layers', async ({
  page,
}) => {
  // Keep drawer controls stationary while checking responsive layout.
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await importDashboard(page)
  const canvas = page.frameLocator('iframe[title="Page canvas"]')
  const sidebar = canvas.locator('.dashboard-grid > [data-layout="sidebar"]')

  await expect(sidebar).toHaveCSS('grid-column-start', '1')

  await page.getByRole('button', { name: 'Editor preview', exact: true }).click()
  const preview = page.frameLocator('iframe[title="Page preview"]')
  const shell = preview.locator('.dashboard-shell')
  const grid = shell.locator('.dashboard-grid')
  const content = grid.locator(':scope > [data-layout="column"]')
  const orders = preview.getByRole('table', { name: 'Recent orders' })
  const customer = orders.getByRole('columnheader', { name: 'Customer', exact: true })

  await expect(grid.locator(':scope > [data-layout="sidebar"]')).toHaveCSS('grid-column-start', '1')
  await expect(content).toHaveCSS('grid-column-start', '2')
  await expect(shell).toHaveCSS('color-scheme', 'dark')
  await expect(customer.getByRole('button')).toHaveCSS('white-space', 'nowrap')

  const metricCards = shell.locator('.dashboard-card-grid').first().locator(':scope > *')

  await expect(metricCards.first()).toHaveCSS('grid-column-start', 'auto')

  const summary = metricCards.filter({ hasText: 'Your store at a glance' })

  await expect(summary).toHaveCSS('grid-column-start', 'span 2')

  const chartCards = shell.locator('.dashboard-card-grid').last().locator(':scope > *')
  const trend = chartCards.filter({ hasText: 'Performance over time' })

  await expect(trend).toHaveCSS('grid-column-start', 'span 2')
  await expect(chartCards.first()).toHaveCSS('grid-column-start', 'auto')

  await page.getByRole('button', { name: 'Tablet', exact: true }).click()

  await expect(summary).toHaveCSS('grid-column-start', '1')
  await expect(summary).toHaveCSS('grid-column-end', '-1')

  await page.getByRole('button', { name: 'Mobile', exact: true }).click()

  await expect(summary).toHaveCSS('grid-column-start', 'auto')

  const openNavigation = preview.getByRole('button', { name: 'Open dashboard navigation' })
  await openNavigation.click()
  const drawer = preview.getByRole('dialog', { name: 'Dashboard navigation' })

  await expect(drawer).toBeVisible()

  await drawer.getByRole('button', { name: 'Close dashboard navigation' }).click()

  await expect(drawer).toBeHidden()
  await expect(openNavigation).toHaveAttribute('aria-expanded', 'false')
  await expect(customer.getByRole('button')).toBeHidden()

  const robin = orders.getByRole('cell', { name: 'Robin Cruz', exact: true })

  await expect(robin.locator('[data-column-label="Customer"]')).toBeVisible()
  await expect(robin).toHaveCSS('grid-column-end', '-1')

  const sort = preview.getByRole('combobox', { name: 'Sort by' })
  await sort.selectOption({ label: 'Customer · Ascending' })

  await expect(orders.locator('tbody tr').first()).toContainText('Jules Park')

  await sort.selectOption({ label: 'Customer · Descending' })

  await expect(orders.locator('tbody tr').first()).toContainText('Taylor Singh')
})
