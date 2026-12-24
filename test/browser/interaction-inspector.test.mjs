import { expect, test } from '../helpers/browser-coverage.mjs'
import { createProject } from '@ui-builder/project-preset'
import { importProject } from '../helpers/project-files.mjs'

async function importSearchActions(page) {
  const project = createProject({
    version: 1,
    nodes: [{ id: 'results-link', type: 'button', props: { text: 'Show results' } }],
  })
  project.pages.push({
    id: 'results',
    name: 'Results',
    slug: 'results',
    version: 1,
    nodes: [
      { id: 'table-search', type: 'tableSearch', props: { text: 'Search results' } },
      {
        id: 'results-panel',
        name: 'Result channels',
        type: 'container',
        props: { text: '', layout: 'tablePanel' },
        children: [
          {
            id: 'results-table',
            type: 'dataTable',
            props: {
              text: 'Channels',
              bareData: true,
              dashboardTable: 'manual',
              dataRows: 'Channel | Sessions\nEmail | 7\nDirect | 9',
            },
          },
        ],
      },
    ],
  })

  await page.goto('/')
  await importProject(page, project, 'search-actions.json')
  await page.getByRole('button', { name: 'Layers', exact: true }).click()
}

async function openActions(page, layerId) {
  await page.locator(`[data-layer-row="${layerId}"] > button[aria-pressed]`).click()
  const inspector = page.getByRole('region', { name: 'Properties', exact: true })
  await inspector.getByRole('button', { name: 'Actions', exact: true }).click()

  return inspector
}

test('button arrival and search settings apply to the selected table in Preview', async ({
  page,
}) => {
  await importSearchActions(page)
  const pages = page.getByRole('combobox', { name: 'Page', exact: true })
  await pages.selectOption('results')
  const searchSettings = await openActions(page, 'table-search')
  await searchSettings
    .getByRole('combobox', { name: 'Search target' })
    .selectOption('results-panel')
  const delay = searchSettings.getByRole('spinbutton', { name: /Debounce/ })
  await delay.fill('0')
  await delay.press('Enter')

  await expect(delay).toHaveValue('0')

  await pages.selectOption('home')
  const buttonSettings = await openActions(page, 'results-link')
  await buttonSettings.getByRole('combobox', { name: 'On press' }).selectOption('page')
  await buttonSettings.getByRole('combobox', { name: 'Destination' }).selectOption('results')
  await buttonSettings
    .getByRole('combobox', { name: 'Filter on arrival' })
    .selectOption('search:results-panel')
  const startingValue = buttonSettings.getByRole('textbox', { name: 'Starting value' })
  await startingValue.fill('Email')
  await startingValue.press('Tab')

  await page.getByRole('button', { name: 'Editor preview', exact: true }).click()
  const preview = page.frameLocator('iframe[title="Page preview"]')
  await preview.getByRole('link', { name: 'Show results' }).click()
  const search = preview.getByRole('searchbox', { name: 'Search results' })
  const table = preview.getByRole('table', { name: 'Channels' })

  await expect(search).toHaveValue('Email')
  await expect(table.getByRole('row', { name: 'Email 7' })).toBeVisible()
  await expect(table.getByRole('row', { name: 'Direct 9' })).toBeHidden()

  await search.fill('Direct')

  await expect(table.getByRole('row', { name: 'Direct 9' })).toBeVisible()
  await expect(table.getByRole('row', { name: 'Email 7' })).toBeHidden()

  await search.fill('Missing channel')
  const clear = preview.getByRole('button', { name: 'Clear filters' })
  await clear.press('Enter')

  await expect(search).toHaveValue('')
  await expect(table.getByRole('button', { name: 'Channel', exact: true })).toBeFocused()
  await expect(table.getByRole('row', { name: 'Email 7' })).toBeVisible()
  await expect(table.getByRole('row', { name: 'Direct 9' })).toBeVisible()
})
