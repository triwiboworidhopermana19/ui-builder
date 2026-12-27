import { createProject } from '@ui-builder/project-preset'
import { expect, test } from '../helpers/browser-coverage.mjs'
import { downloadWebExport, importProject } from '../helpers/project-files.mjs'
import { buildVueAssets, openExport } from '../helpers/web-export.mjs'

function ordersProject() {
  return createProject({
    version: 1,
    nodes: [
      {
        id: 'orders',
        type: 'container',
        props: { text: 'Orders', layout: 'tablePanel' },
        children: [
          {
            id: 'nested-panel',
            type: 'container',
            props: { text: 'Archived orders', layout: 'tablePanel' },
            children: [
              {
                id: 'archive',
                type: 'dataTable',
                props: {
                  text: 'Archive',
                  bareData: true,
                  dashboardTable: 'manual',
                  dataRows: 'Booked | Name\n2025-01-01 | Archived order',
                },
              },
            ],
          },
          {
            id: 'search',
            type: 'tableSearch',
            props: { text: 'Search orders', searchTarget: 'orders' },
          },
          {
            id: 'range',
            type: 'tableDateRangePicker',
            props: {
              text: 'Booked',
              dateFilterLabel: 'Booking dates',
              dateFilterTimeZone: 'Asia/Jakarta',
            },
          },
          {
            id: 'table',
            type: 'dataTable',
            props: {
              text: 'Orders',
              bareData: true,
              dashboardTable: 'manual',
              tableRowDetails: true,
              dataRows: [
                'Booked | Name | Status',
                '2026-12-27T16:59:59Z | Sample earlier | Confirmed',
                '2026-12-27T17:00:00Z | Sample first | Confirmed',
                '2026-12-29 | Sample last | Active',
                '2026-12-30 | Later order | Active',
                '— | Undated order | Pending',
              ].join('\n'),
            },
          },
        ],
      },
    ],
  })
}

async function exerciseRange(surface) {
  const picker = surface.getByRole('group', { name: 'Booking dates' })
  const start = picker.getByLabel('Start date')
  const end = picker.getByLabel('End date')
  const apply = picker.getByRole('button', { name: 'Apply', exact: true })
  const clear = picker.getByRole('button', { name: 'Clear', exact: true })
  const count = surface.locator('.table-date-result-count')
  const search = surface.getByRole('searchbox', { name: 'Search orders' })

  await expect(count).toHaveText('5 results')
  await start.fill('2026-12-28')
  await end.fill('2026-12-29')
  await expect(count).toHaveText('5 results')
  await apply.click()
  await expect(count).toHaveText('2 results')
  await expect(surface.getByRole('row', { name: /Archived order/ })).toBeVisible()
  await expect(surface.getByRole('row', { name: /Sample first/ })).toBeVisible()
  await expect(surface.getByRole('row', { name: /Sample last/ })).toBeVisible()

  await end.fill('2026-12-27')
  await end.press('Enter')
  await expect(picker.getByRole('alert')).toHaveText('End date must be on or after start date.')
  await expect(count).toHaveText('2 results')

  await search.fill('sample')
  await surface.getByRole('button', { name: 'Confirmed', exact: true }).click()
  await expect(count).toHaveText('1 result')
  await clear.click()
  await expect(start).toHaveValue('')
  await expect(end).toHaveValue('')
  await expect(picker.getByRole('alert')).toBeHidden()
  await expect(search).toHaveValue('sample')
  await expect(count).toHaveText('2 results')

  await search.fill('earlier')
  await expect(count).toHaveText('1 result')
  await start.fill('2026-12-29')
  await end.fill('2026-12-29')
  await apply.click()
  await expect(count).toHaveText('0 results')
  await surface.getByRole('button', { name: 'Clear filters', exact: true }).click()
  await expect(count).toHaveText('5 results')
  await expect(start).toHaveValue('')
  await expect(end).toHaveValue('')
  await expect(search).toHaveValue('')
}

test('the optional date range works in Builder, HTML and Vue', async ({
  page,
  context,
  baseURL,
}, testInfo) => {
  await page.goto('/')
  await importProject(page, ordersProject())
  await page.getByRole('button', { name: 'Editor preview', exact: true }).click()
  await exerciseRange(page.frameLocator('iframe[title="Page preview"]'))

  await page.keyboard.press('Escape')
  const html = await downloadWebExport(page, /HTML website/)
  const vue = await downloadWebExport(page, /Vue source/)
  const vueSite = await buildVueAssets(vue, testInfo.outputPath('vue-date-range'))

  for (const files of [html, vueSite]) {
    const output = await context.newPage()
    await openExport(output, baseURL, files)
    await exerciseRange(output)
    await output.close()
  }
})
