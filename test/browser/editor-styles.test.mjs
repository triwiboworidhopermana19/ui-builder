import { expect, test } from '../helpers/browser-coverage.mjs'

test.describe('touch selection', () => {
  test.use({ hasTouch: true, viewport: { width: 390, height: 844 } })

  test('tapping a canvas layer leaves it visible until Properties is opened', async ({ page }) => {
    await page.goto('/')
    await page.getByRole('button', { name: 'Elements', exact: true }).tap()
    await page.getByRole('button', { name: 'Add Text', exact: true }).tap()

    const tabs = page.getByRole('group', { name: 'Mobile workspace' })
    const canvasTab = tabs.getByRole('button', { name: 'Canvas', exact: true })
    const canvas = page.frameLocator('iframe[title="Page canvas"]')
    const layer = canvas.locator('[data-component="text"]')

    await layer.tap()
    await expect(canvasTab).toHaveAttribute('aria-pressed', 'true')
    await expect(layer).toBeVisible()

    await tabs.getByRole('button', { name: 'Properties', exact: true }).tap()
    const inspector = page.getByRole('region', { name: 'Properties', exact: true })
    const text = inspector.getByRole('textbox', { name: 'Text', exact: true })
    await text.fill('Edited on a phone')

    await canvasTab.tap()
    await expect(layer.getByText('Edited on a phone', { exact: true })).toBeVisible()
  })
})

test('the editor layout and data dialog adapt to desktop, tablet, and mobile widths', async ({
  page,
}) => {
  await page.goto('/')
  const workspace = page.locator('.workspace-editor')
  const inspector = page.getByRole('region', { name: 'Properties', exact: true })

  await expect(workspace).toHaveCSS('grid-template-columns', /^256px \d+(?:\.\d+)?px 320px$/)
  await expect(inspector).toHaveCSS('border-left-width', '1px')

  const canvas = page.getByRole('region', { name: 'Canvas', exact: true })
  const devices = page.getByRole('group', { name: 'Device viewport', exact: true })
  const canvasCenter = await canvas.evaluate((element) => {
    const { left, width } = element.getBoundingClientRect()

    return left + width / 2
  })
  const deviceCenter = await devices.evaluate((element) => {
    const { left, width } = element.getBoundingClientRect()

    return left + width / 2
  })

  expect(deviceCenter).toBeCloseTo(canvasCenter, 0)

  await page.setViewportSize({ width: 960, height: 900 })

  const fileActions = page.getByRole('group', { name: 'Canvas files', exact: true })
  const preview = page.getByRole('button', { name: 'Preview', exact: true })
  const [deviceBounds, fileBounds, previewBounds] = await Promise.all([
    devices.boundingBox(),
    fileActions.boundingBox(),
    preview.boundingBox(),
  ])

  expect(fileBounds.x).toBeGreaterThan(deviceBounds.x + deviceBounds.width)
  expect(previewBounds.x + previewBounds.width).toBeLessThan(960)
  expect(previewBounds.y).toBeGreaterThanOrEqual(fileBounds.y)
  expect(previewBounds.y + previewBounds.height).toBeLessThanOrEqual(
    fileBounds.y + fileBounds.height,
  )

  await page.setViewportSize({ width: 850, height: 900 })

  await expect(workspace).toHaveCSS('grid-template-columns', /^224px \d+(?:\.\d+)?px$/)
  await expect(inspector).toHaveCSS('border-top-width', '1px')
  await expect(inspector).toHaveCSS('border-left-width', '0px')

  await page.setViewportSize({ width: 390, height: 844 })

  await expect(workspace).toHaveCSS('grid-template-columns', /^\d+(?:\.\d+)?px$/)
  const mobileWorkspace = page.getByRole('group', { name: 'Mobile workspace', exact: true })
  await expect(mobileWorkspace.getByRole('button', { name: 'Project' })).toHaveAttribute(
    'aria-pressed',
    'true',
  )
  await expect(canvas).toBeHidden()
  await expect(inspector).toBeHidden()
  const toolbarFits = await page
    .locator('.workspace-bar')
    .evaluate((toolbar) => toolbar.scrollWidth <= toolbar.clientWidth)
  expect(toolbarFits).toBe(true)

  const actions = page.getByText('More', { exact: true })
  const save = page.getByRole('button', { name: 'Save project JSON', exact: true })
  await expect(save).toBeHidden()
  await actions.click()
  await expect(save).toBeVisible()
  await save.press('Escape')
  await expect(save).toBeHidden()
  await expect(actions).toBeFocused()

  await page.getByRole('button', { name: 'Elements', exact: true }).click()
  await page.getByRole('searchbox', { name: 'Search library' }).fill('data table')
  await page.getByRole('button', { name: 'Add Data table', exact: true }).click()
  await expect(canvas).toBeVisible()
  const viewport = page.getByRole('combobox', { name: 'Device viewport', exact: true })
  await viewport.selectOption('Mobile')
  await expect(viewport).toHaveValue('Mobile')
  const toolbarHeight = await page
    .locator('.workspace-bar')
    .evaluate((toolbar) => toolbar.clientHeight)
  expect(toolbarHeight).toBeLessThanOrEqual(60)
  await mobileWorkspace.getByRole('button', { name: 'Properties' }).click()
  await expect(canvas).toBeHidden()
  await inspector.getByRole('button', { name: 'Edit table data' }).click()
  const dialog = page.getByRole('dialog', { name: 'Table data', exact: true })

  await expect(dialog).toBeVisible()

  const horizontalGutter = await dialog.evaluate((element) => {
    const { left, right } = element.getBoundingClientRect()

    return Math.min(left, element.ownerDocument.documentElement.clientWidth - right)
  })

  expect(horizontalGutter).toBeGreaterThanOrEqual(16)
  await expect(dialog.locator('.dashboard-data-scroll')).toHaveCSS('overflow-x', 'auto')

  await dialog.getByRole('button', { name: 'Cancel' }).click()

  await expect(dialog).toBeHidden()
})
