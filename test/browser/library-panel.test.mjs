import { expect, test } from '../helpers/browser-coverage.mjs'
import { readFile } from 'node:fs/promises'
import { createProject } from '@ui-builder/project-preset'
import { downloadProjectJson, importJson, importProject } from '../helpers/project-files.mjs'

test('layout elements compose a container with rows and columns', async ({ page }) => {
  await page.goto('/')
  const library = page.getByRole('region', { name: 'Library', exact: true })
  const properties = page.getByRole('region', { name: 'Properties', exact: true })
  const addInside = properties.getByRole('button', { name: 'Add inside', exact: true })
  const insertionTarget = library.getByRole('group', { name: 'Insertion target' })

  await library.getByRole('button', { name: 'Elements', exact: true }).click()
  await library.getByRole('button', { name: 'Add Container', exact: true }).click()
  await addInside.click()
  await expect(insertionTarget).toContainText('Inside Container')
  await library.getByRole('button', { name: 'Add Row', exact: true }).click()

  await addInside.click()
  await expect(insertionTarget).toContainText('Inside Row')
  await library.getByRole('button', { name: 'Add Heading', exact: true }).click()
  await properties.getByRole('button', { name: 'Back to section' }).click()
  await addInside.click()
  await library.getByRole('button', { name: 'Add Column', exact: true }).click()
  await addInside.click()
  await expect(insertionTarget).toContainText('Inside Column')
  await library.getByRole('button', { name: 'Add Text', exact: true }).click()

  const saved = await downloadProjectJson(page)
  const project = JSON.parse(await readFile(await saved.path(), 'utf8'))
  const [container] = project.pages[0].nodes
  expect(project.pages[0].nodes).toHaveLength(1)
  expect(container.type).toBe('container')
  expect(
    container.children.map(({ name, type, props, children }) => ({
      name,
      type,
      layout: props.layout,
      children: children.map((child) => child.type),
    })),
  ).toEqual([
    { name: 'Row', type: 'container', layout: 'row', children: ['heading'] },
    { name: 'Column', type: 'container', layout: 'column', children: ['text'] },
  ])

  await importProject(page, project)
  const canvas = page.frameLocator('iframe[title="Page canvas"]')
  await expect(canvas.locator('[data-layout="row"]').getByRole('heading')).toBeVisible()
  const layers = page.getByRole('region', { name: 'Layers', exact: true })
  await layers.getByRole('button', { name: 'Row Container', exact: true }).click()
  await properties.getByRole('button', { name: 'Design', exact: true }).click()
  const layout = properties.getByRole('region', { name: 'Layout', exact: true })
  await expect(layout.getByText('Row', { exact: true })).toBeVisible()
  await expect(layout.getByRole('combobox', { name: 'Container layout' })).toHaveCount(0)
})

test('Library tabs fit on tablet and block insertion preserves history', async ({ page }) => {
  await page.setViewportSize({ width: 850, height: 900 })
  await page.goto('/')
  const project = createProject({
    version: 1,
    nodes: [
      {
        id: 'details',
        name: 'Details',
        type: 'container',
        props: { text: '', layout: 'column' },
        children: [{ id: 'intro', type: 'text', props: { text: 'Store details' } }],
      },
    ],
  })
  await importProject(page, project, 'library.json')

  await page.getByRole('button', { name: 'Library', exact: true }).click()
  const library = page.getByRole('region', { name: 'Library', exact: true })
  const tabs = library.getByRole('group', { name: 'Library view' })

  for (const name of ['Elements', 'Blocks', 'Template']) {
    await expect(tabs.getByRole('button', { name, exact: true })).toBeInViewport({ ratio: 0.98 })
  }
  await expect(tabs.getByRole('button', { name: 'Scroll Library tabs right' })).toBeHidden()

  await tabs.getByRole('button', { name: 'Blocks', exact: true }).press('Enter')
  await library.getByRole('searchbox', { name: 'Search library' }).fill('  EXPANDABLE answers  ')
  const faq = library.getByRole('button', { name: 'Add FAQ section' })

  await expect(library.locator('.workspace-block-card')).toHaveCount(1)
  await expect(faq.locator('.thumb-disclosure')).toHaveCount(3)

  const canvas = page.frameLocator('iframe[title="Page canvas"]')

  const headings = canvas.locator('[data-component="heading"]').filter({
    hasText: 'Frequently asked questions',
  })

  const undo = page.getByRole('button', { name: 'Undo', exact: true })
  await faq.press('Enter')
  await faq.press('Enter')

  await expect(headings).toHaveCount(2)

  const ids = await headings.evaluateAll((nodes) => nodes.map((node) => node.dataset.nodeId))

  expect(new Set(ids).size).toBe(2)

  await undo.click()

  await expect(headings).toHaveCount(1)

  const dropTarget = canvas.locator('[data-parent-id="details"]')

  const dropPoint = await dropTarget.evaluate((list) => {
    const bounds = list.getBoundingClientRect()

    return { clientX: bounds.left + bounds.width / 2, clientY: bounds.bottom - 1 }
  })

  const dataTransfer = await faq.evaluateHandle(
    (button) => new button.ownerDocument.defaultView.DataTransfer(),
  )
  await faq.dispatchEvent('dragstart', { dataTransfer })
  await dropTarget.dispatchEvent('dragover', dropPoint)
  await dropTarget.dispatchEvent('drop', dropPoint)
  await faq.dispatchEvent('dragend')
  await dataTransfer.dispose()

  const nestedFaq = dropTarget.getByText('Frequently asked questions', { exact: true })

  await expect(nestedFaq).toBeVisible()

  await undo.click()

  await expect(nestedFaq).toHaveCount(0)
  await expect(headings).toHaveCount(1)
})

test('Store dashboard inserts as editable AdminCN layers and survives a JSON round trip', async ({
  page,
}) => {
  await page.goto('/')
  const project = createProject({
    version: 1,
    nodes: [
      { id: 'workspace', type: 'container', props: { text: '', layout: 'column' }, children: [] },
    ],
  })
  await importProject(page, project)

  await page.getByRole('button', { name: 'Library', exact: true }).click()
  const library = page.getByRole('region', { name: 'Library', exact: true })
  await library.getByRole('button', { name: 'Blocks', exact: true }).click()
  await library.getByRole('searchbox', { name: 'Search library' }).fill('Store dashboard')
  const starter = library.getByRole('button', { name: 'Add Store dashboard', exact: true })
  const canvas = page.frameLocator('iframe[title="Page canvas"]')
  const dashboards = canvas.locator('[data-dashboard-theme="admin"]')
  await starter.press('Enter')
  await starter.press('Enter')

  await expect(dashboards).toHaveCount(2)

  const ids = await canvas
    .locator('[data-node-id]')
    .evaluateAll((nodes) => nodes.map((node) => node.dataset.nodeId))

  expect(new Set(ids).size).toBe(ids.length)

  const undo = page.getByRole('button', { name: 'Undo', exact: true })
  await undo.click()

  await expect(dashboards).toHaveCount(1)

  const dropTarget = canvas.locator('[data-parent-id="workspace"]')

  const dropPoint = await dropTarget.evaluate((list) => {
    const bounds = list.getBoundingClientRect()

    return { clientX: bounds.left + bounds.width / 2, clientY: bounds.bottom - 1 }
  })

  const dataTransfer = await starter.evaluateHandle(
    (button) => new button.ownerDocument.defaultView.DataTransfer(),
  )
  await starter.dispatchEvent('dragstart', { dataTransfer })
  await dropTarget.dispatchEvent('dragover', dropPoint)
  await dropTarget.dispatchEvent('drop', dropPoint)
  await starter.dispatchEvent('dragend')
  await dataTransfer.dispose()
  const nested = dropTarget.locator('[data-dashboard-theme="admin"]')

  await expect(nested).toHaveCount(1)

  await undo.click()

  await expect(nested).toHaveCount(0)

  const download = await downloadProjectJson(page)
  await importJson(page, await readFile(await download.path()), 'admin-dashboard.json')
  await page.getByRole('button', { name: 'Editor preview', exact: true }).click()
  const preview = page.frameLocator('iframe[title="Page preview"]')

  await expect(preview.getByRole('heading', { name: 'Sample recent orders' })).toBeVisible()

  await page.getByRole('button', { name: 'Mobile', exact: true }).click()
  const openNavigation = preview.getByRole('button', { name: 'Open dashboard navigation' })
  await openNavigation.click()
  const navigation = preview.getByRole('dialog', { name: 'Dashboard navigation' })
  await navigation.getByRole('button', { name: 'Orders', exact: true }).click()

  await expect(openNavigation).toBeFocused()
  await expect(preview.getByRole('cell', { name: 'Robin Cruz' })).toBeVisible()
})
