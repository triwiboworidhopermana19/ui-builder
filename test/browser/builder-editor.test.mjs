import { expect, test } from '../helpers/browser-coverage.mjs'
import { createProject } from '@ui-builder/project-preset'
import { createReusableInstance } from '@ui-builder/core/reusableComponents'
import { downloadProjectJson, importJson, importProject } from '../helpers/project-files.mjs'
import { readFile } from 'node:fs/promises'

test('shows which pages use shared sections and linked components before editing', async ({
  page,
}) => {
  const component = {
    id: 'summary-component',
    name: 'Summary',
    root: { id: 'main-summary', type: 'heading', props: { text: 'Summary' } },
  }

  let nextId = 0
  const copy = () => createReusableInstance(component, () => `summary-${++nextId}`)

  const header = {
    id: 'workspace-header',
    type: 'container',
    name: 'Workspace header',
    props: { text: '', layout: 'inline', landmark: 'header' },
    children: [copy()],
  }

  const project = createProject({ version: 1, nodes: [header, copy(), copy()] })
  project.sharedSections.push(header)
  project.reusableComponents.push(component, { ...component, id: 'unused', name: 'Unused summary' })
  project.pages.push(
    { version: 1, id: 'orders', name: 'Orders', slug: 'orders', nodes: [header] },
    { version: 1, id: 'archive', name: 'Archive', slug: 'archive', nodes: [] },
  )

  await page.goto('/')
  await importProject(page, project)
  await page.getByRole('button', { name: 'Reuse', exact: true }).click()
  const reuse = page.getByRole('region', { name: 'Reuse', exact: true })
  const summaryUsage = reuse.getByRole('group', { name: 'Usage for Summary', exact: true })
  await summaryUsage.locator('summary').click({ timeout: 3000 })

  await expect(summaryUsage.getByRole('listitem')).toHaveCount(2)
  await expect(summaryUsage.getByRole('listitem').filter({ hasText: 'Home' })).toContainText(
    '3 copies',
  )
  await expect(summaryUsage.getByRole('listitem').filter({ hasText: 'Orders' })).toContainText(
    '1 copy',
  )
  await expect(reuse.getByRole('group', { name: 'Usage for Unused summary' })).toContainText(
    'Not used on any page',
  )

  const pagePicker = page.getByRole('combobox', { name: 'Page', exact: true })
  const canvas = page.frameLocator('iframe[title="Page canvas"]')
  const ordersLink = summaryUsage.getByRole('button', { name: 'Open Orders on canvas' })
  await ordersLink.press('Enter', { timeout: 3000 })

  await expect(pagePicker).toHaveValue('orders')
  await expect(canvas.getByRole('heading', { name: 'Summary' })).toHaveCount(1)
  await expect(ordersLink).toBeFocused()

  await summaryUsage.getByRole('button', { name: 'Open Home on canvas' }).click()

  await expect(canvas.getByRole('heading', { name: 'Summary' })).toHaveCount(3)

  const headerUsage = reuse.getByRole('group', { name: 'Usage for Workspace header' })
  await headerUsage.locator('summary').click()

  await expect(headerUsage.getByRole('listitem')).toHaveText([/Home/, /Orders/])

  await reuse.getByRole('button', { name: 'Select Workspace header' }).click()
  const properties = page.getByRole('region', { name: 'Properties' })

  await expect(properties.getByRole('group', { name: 'Usage for Workspace header' })).toContainText(
    'Orders',
  )

  await properties
    .getByRole('group', { name: 'Usage for Workspace header' })
    .getByRole('button', { name: 'Open Orders on canvas' })
    .click()

  await expect(pagePicker).toHaveValue('orders')

  await page.getByRole('button', { name: 'Reuse', exact: true }).click()
  await reuse.getByRole('button', { name: 'Edit main component for Summary', exact: true }).click()
  const mainComponent = page.getByRole('region', { name: 'Main component' })

  await expect(mainComponent).toBeVisible()

  await properties.getByRole('textbox', { name: 'Text', exact: true }).fill('Updated summary')
  const openHome = mainComponent.getByRole('button', { name: 'Open Home on canvas' })
  page.once('dialog', (dialog) => dialog.dismiss())
  await openHome.click()

  await expect(mainComponent).toBeVisible()

  page.once('dialog', (dialog) => dialog.accept())
  await openHome.click()

  await expect(pagePicker).toHaveValue(project.homePageId)
  await expect(canvas.getByRole('heading', { name: 'Updated summary' })).toHaveCount(3)
})

test('invalid import preserves the canvas, and shortcuts work inside the canvas and preview', async ({
  page,
}) => {
  await page.goto('/')
  const project = createProject({
    version: 1,
    nodes: [
      { id: 'welcome', type: 'heading', props: { text: 'Welcome to the store' } },
      {
        id: 'bag',
        type: 'button',
        props: { text: 'Shopping bag', action: { kind: 'openBag' }, bagCounter: 'hidden' },
      },
    ],
  })
  await importProject(page, project, 'editor-project.json')

  const canvas = page.frameLocator('iframe[title="Page canvas"]')
  const heading = canvas.getByRole('heading', { name: 'Welcome to the store' })

  await expect(heading).toBeVisible()

  await importJson(page, '{invalid json', 'editor-project.json')

  await expect(page.getByRole('alert')).toHaveText('Choose a valid UI Builder canvas JSON file.')
  await expect(heading).toBeVisible()

  const canvasPage = canvas.getByRole('main', { name: 'Page canvas' })
  await canvasPage.press('Control+z')

  await expect(heading).toHaveCount(0)

  await canvasPage.press('Control+Shift+z')

  await expect(heading).toBeVisible()

  await page.getByRole('button', { name: 'Editor preview', exact: true }).click()
  const preview = page.frameLocator('iframe[title="Page preview"]')
  const bagButton = preview.getByRole('button', { name: 'Shopping bag' })
  await bagButton.click()
  const bag = preview.getByRole('dialog', { name: 'Shopping bag' })

  await expect(bag).toBeVisible()

  await bag.getByRole('button', { name: 'Close' }).press('Escape')

  await expect(bag).toBeHidden()
  await expect(page.getByRole('button', { name: 'Back to editor' })).toBeVisible()

  await bagButton.press('Escape')

  await expect(page.getByRole('button', { name: 'Editor preview', exact: true })).toBeFocused()
  await expect(heading).toBeVisible()
})

test('component insertion, duplication, deletion, and history keep the canvas in sync', async ({
  page,
}) => {
  await page.goto('/')

  const library = page.getByRole('region', { name: 'Library', exact: true })
  await library.getByRole('button', { name: 'Elements', exact: true }).click()
  await library.getByRole('button', { name: 'Add Text', exact: true }).click()

  const canvas = page.frameLocator('iframe[title="Page canvas"]')
  const textLayers = canvas.locator('[data-component="text"]')

  await expect(textLayers).toHaveCount(1)

  await page.getByRole('button', { name: 'Layers', exact: true }).click()
  const layerActions = page.locator('summary[aria-label="Layer actions"]')
  await layerActions.press('Enter')
  await page.getByRole('button', { name: 'Duplicate layer' }).click()

  await expect(textLayers).toHaveCount(2)

  await page.getByRole('button', { name: 'Undo', exact: true }).click()

  await expect(textLayers).toHaveCount(1)

  await page.getByRole('button', { name: 'Redo', exact: true }).click()

  await expect(textLayers).toHaveCount(2)

  const layers = page.getByRole('region', { name: 'Layers', exact: true })
  const properties = page.getByRole('region', { name: 'Properties', exact: true })

  await expect(layers.getByRole('button', { name: 'Delete layer' })).toHaveCount(0)
  await properties.getByRole('button', { name: 'Delete layer' }).click()

  await expect(textLayers).toHaveCount(1)

  await page.getByRole('button', { name: 'Undo', exact: true }).click()

  await expect(textLayers).toHaveCount(2)

  await page.getByRole('button', { name: 'Redo', exact: true }).click()

  await expect(textLayers).toHaveCount(1)
})

test('removing a component copy or saved component preserves the other page content', async ({
  page,
}) => {
  const component = {
    id: 'promo',
    name: 'Promo banner',
    root: {
      id: 'promo-root',
      name: 'Promo banner',
      type: 'container',
      props: { text: '' },
      children: [{ id: 'promo-title', type: 'heading', props: { text: 'Weekend sale' } }],
    },
  }

  let nextId = 0
  const createCopy = () => createReusableInstance(component, () => `promo-copy-${++nextId}`)
  const homeCopy = createCopy()
  const shopCopy = createCopy()
  shopCopy.children[0].props.text = 'Shop specials'
  const project = createProject({ version: 1, nodes: [homeCopy] })
  project.pages.push({ version: 1, id: 'shop', slug: 'shop', name: 'Shop', nodes: [shopCopy] })
  project.reusableComponents.push(component)

  await page.goto('/')
  await importProject(page, project)
  const canvas = page.frameLocator('iframe[title="Page canvas"]')
  const homeTitle = canvas.getByRole('heading', { name: 'Weekend sale' })
  const shopTitle = canvas.getByRole('heading', { name: 'Shop specials' })
  const copies = canvas.locator('[data-reusable-instance]')
  const pagePicker = page.getByRole('combobox', { name: 'Page', exact: true })
  const undo = page.getByRole('button', { name: 'Undo', exact: true })
  const openReuse = () => page.getByRole('button', { name: 'Reuse', exact: true }).click()

  await canvas
    .locator(`[data-node-id="${homeCopy.children[0].id}"] > .canvas-node-toolbar .select-action`)
    .press('Enter')

  await expect(page.getByRole('button', { name: 'Remove copy', exact: true })).toBeHidden()

  const selectCopy = page.getByRole('button', { name: 'Select copy', exact: true })

  await expect(selectCopy).toBeVisible()

  await selectCopy.click()
  await page.getByRole('button', { name: 'Remove copy', exact: true }).click()

  await expect(homeTitle).toHaveCount(0)

  await openReuse()
  const removeSaved = page.getByRole('button', { name: 'Remove Promo banner from Reuse' })

  await expect(removeSaved).toBeVisible()

  await undo.click()

  await expect(homeTitle).toBeVisible()
  await expect(copies).toHaveCount(1)

  await removeSaved.click()

  await expect(removeSaved).toHaveCount(0)
  await expect(homeTitle).toBeVisible()
  await expect(copies).toHaveCount(0)

  await pagePicker.selectOption('shop')

  await expect(shopTitle).toBeVisible()
  await expect(copies).toHaveCount(0)

  await undo.click()

  await expect(copies).toHaveCount(1)

  await openReuse()

  await expect(removeSaved).toBeVisible()

  await removeSaved.click()
  const saved = await downloadProjectJson(page)
  await importJson(page, await readFile(await saved.path()))

  await expect(page.getByText('Canvas imported.', { exact: true })).toBeVisible()
  await expect(homeTitle).toBeVisible()
  await expect(copies).toHaveCount(0)

  await pagePicker.selectOption('shop')

  await expect(shopTitle).toBeVisible()
  await expect(copies).toHaveCount(0)
})

test('saving and editing a reusable component restores Reuse and updates both copies', async ({
  page,
}) => {
  await page.goto('/')
  const project = createProject({
    version: 1,
    nodes: [
      {
        id: 'banner',
        type: 'container',
        name: 'Promo banner',
        props: { text: '', layout: 'column' },
        children: [{ id: 'title', type: 'heading', props: { text: 'Weekend sale' } }],
      },
    ],
  })
  await importProject(page, project, 'editor-project.json')

  const dock = page.getByRole('group', { name: 'Workspace panels' })
  await dock.getByRole('button', { name: 'Layers', exact: true }).click()
  const layers = page.getByRole('region', { name: 'Layers', exact: true })
  await layers.getByRole('button', { name: /^Promo banner/ }).click()
  await page.getByRole('button', { name: 'Content', exact: true }).click()
  await page.getByRole('button', { name: 'Save as component' }).click()
  const dialog = page.getByRole('dialog', { name: 'Save as component' })

  await expect(dialog.getByRole('textbox', { name: 'Component name' })).toHaveValue('Promo banner')

  await dialog.getByRole('button', { name: 'Save component' }).click()

  await expect(layers).toBeVisible()
  await expect(page.getByRole('button', { name: 'Edit main component', exact: true })).toBeVisible()

  await dock.getByRole('button', { name: 'Reuse', exact: true }).click()
  const reuse = page.getByRole('region', { name: 'Reuse', exact: true })
  await reuse.getByRole('button', { name: 'Add Promo banner' }).click()
  const canvas = page.frameLocator('iframe[title="Page canvas"]')
  const instances = canvas.locator('[data-reusable-instance]')

  await expect(instances).toHaveCount(2)

  const editMain = reuse.getByRole('button', { name: 'Edit main component for Promo banner' })
  await editMain.click()
  const mainEditor = page.getByRole('region', { name: 'Main component', exact: true })

  await expect(mainEditor.getByRole('heading', { name: 'Promo banner' })).toBeFocused()

  await dock.getByRole('button', { name: 'Library', exact: true }).click()
  await page.getByRole('button', { name: 'Elements', exact: true }).click()
  await page.getByRole('button', { name: 'Add Text', exact: true }).click()
  await page.getByRole('button', { name: 'Apply changes' }).click()

  await expect(editMain).toBeVisible()
  await expect(instances).toHaveCount(2)
  await expect(instances.locator('[data-component="text"]')).toHaveCount(2)
})

test('main component structure changes preserve instance overrides through Undo', async ({
  page,
}) => {
  await page.goto('/')
  const component = {
    id: 'promo-component',
    name: 'Promo banner',
    root: {
      id: 'promo-root',
      type: 'container',
      name: 'Promo banner',
      props: { text: '', layout: 'column' },
      children: [{ id: 'promo-title', type: 'heading', props: { text: 'Weekend sale' } }],
    },
  }

  const project = createProject({ version: 1, nodes: [] })
  project.reusableComponents.push(component)
  let nextId = 0
  const first = createReusableInstance(component, () => `promo-instance-${++nextId}`)
  const second = createReusableInstance(component, () => `promo-instance-${++nextId}`)
  first.children[0].props.text = 'Custom instance title'
  project.pages[0].nodes.push(first, second)
  await importProject(page, project, 'editor-project.json')

  const dock = page.getByRole('group', { name: 'Workspace panels' })
  await dock.getByRole('button', { name: 'Reuse', exact: true }).click()
  await page.getByRole('button', { name: 'Edit main component for Promo banner' }).click()
  await dock.getByRole('button', { name: 'Library', exact: true }).click()
  await page.getByRole('button', { name: 'Elements', exact: true }).click()
  await page.getByRole('button', { name: 'Add Text', exact: true }).click()
  await page.getByRole('button', { name: 'Apply changes' }).click()

  const canvas = page.frameLocator('iframe[title="Page canvas"]')
  const instances = canvas.locator('[data-reusable-instance]')

  await expect(instances.getByRole('heading', { name: 'Custom instance title' })).toBeVisible()
  await expect(instances.getByRole('heading', { name: 'Weekend sale' })).toBeVisible()
  await expect(instances.locator('[data-component="text"]')).toHaveCount(2)

  await page.getByRole('button', { name: 'Undo', exact: true }).click()

  await expect(instances.locator('[data-component="text"]')).toHaveCount(0)
  await expect(instances.getByRole('heading', { name: 'Custom instance title' })).toBeVisible()
  await expect(instances.getByRole('heading', { name: 'Weekend sale' })).toBeVisible()
})
