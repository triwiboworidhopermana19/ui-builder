import { readFile } from 'node:fs/promises'
import { expect, test } from '../helpers/browser-coverage.mjs'
import { createProject } from '@ui-builder/project-preset'
import { downloadProjectJson, importProject } from '../helpers/project-files.mjs'

test('imports one page with its dependencies and flags navigation to pages left behind', async ({
  page,
}) => {
  const header = {
    id: 'report-header',
    type: 'container',
    name: 'Report navigation',
    props: { text: '', layout: 'inline', landmark: 'nav' },
    children: [
      {
        id: 'source-home-link',
        type: 'button',
        props: { text: 'Source overview', action: { kind: 'page', target: 'home' } },
      },
      {
        id: 'source-report-link',
        type: 'button',
        props: { text: 'Report', action: { kind: 'page', target: 'report' } },
      },
    ],
  }

  const destination = createProject({
    version: 1,
    nodes: [{ id: 'destination-title', type: 'heading', props: { text: 'Destination home' } }],
  })

  const source = {
    ...createProject(),
    sharedSections: [header],
    pages: [
      { id: 'home', version: 1, name: 'Source home', slug: 'home', nodes: [] },
      {
        id: 'report',
        version: 1,
        name: 'Report',
        slug: 'report',
        nodes: [
          { sharedSectionId: header.id },
          { id: 'report-title', type: 'heading', props: { text: 'Weekly report' } },
        ],
      },
    ],
  }

  await page.goto('/')
  await importProject(page, destination)
  await page.locator('summary[aria-label="Page options"]').click()
  await page.getByRole('button', { name: 'Import a page', exact: true }).click({ timeout: 3000 })
  const dialog = page.getByRole('dialog', { name: 'Import a page' })
  const file = dialog.getByLabel('Builder JSON file')
  await file.setInputFiles({
    name: 'invalid.json',
    mimeType: 'application/json',
    buffer: Buffer.from('{}'),
  })

  await expect(dialog.getByRole('alert')).toContainText('Choose a valid UI Builder')

  await file.setInputFiles({
    name: 'source.builder.json',
    mimeType: 'application/json',
    buffer: Buffer.from(JSON.stringify(source)),
  })
  await dialog.getByRole('combobox', { name: 'Page to import' }).selectOption('report')
  await dialog.getByRole('button', { name: 'Import page', exact: true }).click()

  await expect(dialog).toContainText('Source overview')
  await expect(dialog).toContainText('1 navigation issue')

  await dialog.getByRole('button', { name: 'Done', exact: true }).click()

  const picker = page.getByRole('combobox', { name: 'Page', exact: true })
  const canvas = page.frameLocator('iframe[title="Page canvas"]')

  await expect(picker.locator('option')).toHaveText(['Home', 'Report'])
  await expect(canvas.getByRole('heading', { name: 'Weekly report' })).toBeVisible()

  await page.getByRole('button', { name: 'Undo', exact: true }).click()

  await expect(picker.locator('option')).toHaveText(['Home'])
  await expect(canvas.getByRole('heading', { name: 'Destination home' })).toBeVisible()

  await page.getByRole('button', { name: 'Redo', exact: true }).click()

  await expect(canvas.getByRole('heading', { name: 'Weekly report' })).toBeVisible()

  const saved = await downloadProjectJson(page)
  const project = JSON.parse(await readFile(await saved.path(), 'utf8'))

  expect(project.homePageId).toBe('home')
  expect(project.sharedSections).toHaveLength(1)
  expect(project.pages[1].nodes[0]).toEqual({ sharedSectionId: project.sharedSections[0].id })

  await page.getByRole('button', { name: 'Editor preview', exact: true }).click()
  const preview = page.frameLocator('iframe[title="Page preview"]')

  await expect(preview.getByRole('link', { name: 'Report', exact: true })).toHaveAttribute(
    'aria-current',
    'page',
  )
  await expect(preview.getByRole('link', { name: 'Source overview' })).toHaveCount(0)
})

function productCard(id, title, category) {
  return {
    id,
    type: 'container',
    props: { text: '', layout: 'product' },
    children: [
      { id: `${id}-title`, type: 'heading', props: { text: title } },
      { id: `${id}-category`, type: 'productCategory', props: { text: category } },
    ],
  }
}

test('duplicating a page preserves shared sections and remaps its local filter targets', async ({
  page,
}) => {
  const header = {
    id: 'shared-header',
    type: 'container',
    name: 'Store header',
    props: { text: '', layout: 'row', landmark: 'header' },
    children: [{ id: 'shared-title', type: 'heading', props: { text: 'Shared store' } }],
  }

  const project = createProject({
    version: 1,
    nodes: [
      header,
      {
        id: 'local-catalog',
        type: 'container',
        name: 'Ceramics catalog',
        props: { text: '', layout: 'catalog' },
        children: [
          {
            id: 'local-category',
            type: 'catalogCategory',
            props: { text: 'Ceramics', targetCategory: 'Ceramics' },
          },
          productCard('clay-cup', 'Clay cup', 'Ceramics'),
          productCard('linen-runner', 'Linen runner', 'Textiles'),
        ],
      },
      {
        id: 'filter-link',
        type: 'button',
        props: {
          text: 'Show ceramics',
          action: {
            kind: 'page',
            target: 'home',
            filter: { target: 'local-catalog', key: 'category', value: 'Ceramics' },
          },
        },
      },
    ],
  })
  project.sharedSections.push(header)

  await page.goto('/')
  await importProject(page, project, 'pages-project.json')

  await expect(page.getByRole('button', { name: 'Duplicate page' })).toBeHidden()

  await page.locator('summary[aria-label="Page options"]').press('Enter')
  await page.getByRole('button', { name: 'Duplicate page' }).click()
  const dialog = page.getByRole('dialog', { name: 'Duplicate page' })
  await dialog.getByRole('textbox', { name: 'Name' }).fill('Home copy')
  await dialog.getByRole('textbox', { name: 'URL slug' }).fill('home-copy')
  await dialog.getByRole('button', { name: 'Save page' }).click()

  const canvas = page.frameLocator('iframe[title="Page canvas"]')

  await expect(canvas.getByRole('heading', { name: 'Shared store' })).toBeVisible()

  const download = await downloadProjectJson(page)
  const exported = JSON.parse(await readFile(await download.path(), 'utf8'))
  const [original, duplicate] = exported.pages
  const shared = exported.sharedSections[0]
  const originalLink = original.nodes.find((node) => node.id === 'filter-link')
  const duplicateCatalog = duplicate.nodes.find((node) => node.type === 'container')
  const duplicateLink = duplicate.nodes.find((node) => node.type === 'button')

  expect(original.nodes[0]).toEqual({ sharedSectionId: shared.id })
  expect(duplicate.nodes[0]).toEqual({ sharedSectionId: shared.id })
  expect(duplicateCatalog.id).not.toBe('local-catalog')
  expect(duplicateLink.id).not.toBe('filter-link')
  expect(originalLink.props.action).toMatchObject({ target: 'home' })
  expect(duplicateLink.props.action).toMatchObject({
    target: duplicate.id,
    filter: { target: duplicateCatalog.id, key: 'category', value: 'Ceramics' },
  })

  await page.getByRole('button', { name: 'Editor preview', exact: true }).click()
  const preview = page.frameLocator('iframe[title="Page preview"]')
  const linen = preview.getByRole('heading', { name: 'Linen runner' })
  const cup = preview.getByRole('heading', { name: 'Clay cup' })

  await expect(linen).toBeVisible()

  await preview.getByRole('link', { name: 'Show ceramics' }).click()

  await expect(page).toHaveURL(/previewPage=home-copy/)
  await expect(cup).toBeVisible()
  await expect(linen).toBeHidden()

  await page.getByRole('button', { name: 'Back to editor', exact: true }).click()
  await page.getByRole('combobox', { name: 'Page', exact: true }).selectOption('home')
  await page.getByRole('button', { name: 'Editor preview', exact: true }).click()

  await expect(linen).toBeVisible()

  await preview.getByRole('link', { name: 'Show ceramics' }).click()

  await expect(page).toHaveURL(/previewPage=home(?:&|$)/)
  await expect(cup).toBeVisible()
  await expect(linen).toBeHidden()
})
