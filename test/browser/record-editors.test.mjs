import { expect, test } from '../helpers/browser-coverage.mjs'
import { zipSync } from 'fflate'
import { createProject } from '@ui-builder/project-preset'
import { importProject } from '../helpers/project-files.mjs'

function workbook(rows) {
  const cell = (value, row, column) => {
    const reference = `${String.fromCharCode(65 + column)}${row + 1}`

    return `<c r="${reference}" t="inlineStr"><is><t>${value}</t></is></c>`
  }

  const sheetRows = rows
    .map(
      (row, rowIndex) =>
        `<row r="${rowIndex + 1}">${row.map((value, column) => cell(value, rowIndex, column)).join('')}</row>`,
    )
    .join('')

  const files = {
    '[Content_Types].xml': `<?xml version="1.0"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/></Types>`,
    '_rels/.rels': `<?xml version="1.0"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>`,
    'xl/workbook.xml': `<?xml version="1.0"?><workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets><sheet name="Data Table" sheetId="1" r:id="rId1"/></sheets></workbook>`,
    'xl/_rels/workbook.xml.rels': `<?xml version="1.0"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/></Relationships>`,
    'xl/worksheets/sheet1.xml': `<?xml version="1.0"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetData>${sheetRows}</sheetData></worksheet>`,
  }

  return zipSync(
    Object.fromEntries(
      Object.entries(files).map(([name, value]) => [name, new TextEncoder().encode(value)]),
    ),
  )
}

async function openRecordEditor(page, kind, source) {
  const title = kind === 'chart' ? 'Chart data' : 'Table data'

  const project = createProject({
    version: 1,
    nodes: [
      {
        id: 'traffic-data',
        type: kind === 'chart' ? 'chart' : 'dataTable',
        props: { text: 'Traffic sources', dataRows: source, bareData: true },
      },
    ],
  })
  await page.goto('/')
  await importProject(page, project, 'records.json')
  await page.getByRole('button', { name: 'Layers', exact: true }).click()
  await page.locator('[data-layer-row="traffic-data"] > button[aria-pressed]').click()
  const inspector = page.getByRole('region', { name: 'Properties', exact: true })
  await inspector.getByRole('button', { name: `Edit ${title.toLowerCase()}` }).click()

  return page.getByRole('dialog', { name: title })
}

async function pasteText(locator, text) {
  await locator.evaluate((element, content) => {
    const browser = element.ownerDocument.defaultView
    const transfer = new browser.DataTransfer()
    transfer.setData('text/plain', content)
    element.dispatchEvent(
      new browser.ClipboardEvent('paste', { bubbles: true, clipboardData: transfer }),
    )
  }, text)
}

test('table editor pastes TSV into the draft and saves it', async ({ page }) => {
  const dialog = await openRecordEditor(page, 'table', 'Channel | Sessions\nDirect | 20')
  await expect(dialog.getByRole('button', { name: 'Add column' })).toBeFocused()

  await pasteText(
    dialog.getByLabel('Column 1 name'),
    '"Traffic\nsource"\tVisits\nDirect\t25\nSearch\t40',
  )

  await expect(dialog.getByLabel('Visits, record 2')).toHaveValue('40')

  await dialog.getByRole('button', { name: 'Save data' }).click()
  const table = page.frameLocator('iframe').getByRole('table', { name: 'Traffic sources' })

  await expect(table.getByRole('columnheader', { name: 'Traffic source' })).toBeVisible()
  await expect(table.getByRole('row', { name: 'Search 40' })).toBeVisible()
})

test('chart editor reports invalid workbook values and keeps the draft open', async ({ page }) => {
  const dialog = await openRecordEditor(page, 'chart', 'Direct | 20')
  await expect(dialog.getByRole('button', { name: 'Add record' })).toBeFocused()

  const [chooser] = await Promise.all([
    page.waitForEvent('filechooser'),
    dialog.getByRole('button', { name: 'Upload Excel' }).click(),
  ])
  await chooser.setFiles({
    name: 'invalid.xlsx',
    mimeType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    buffer: Buffer.from(
      workbook([
        ['Label', 'Value'],
        ['Direct', 'invalid'],
      ]),
    ),
  })
  await dialog.getByRole('button', { name: 'Replace draft' }).click()

  await expect(dialog.getByRole('alert')).toContainText('labels and numeric values')
  await expect(dialog.getByLabel('Value, row 1')).toHaveValue('20')
  await expect(dialog).toBeVisible()
})

test('table editor imports a worksheet into an empty table and saves its records', async ({
  page,
}) => {
  const dialog = await openRecordEditor(page, 'table', '')

  const [chooser] = await Promise.all([
    page.waitForEvent('filechooser'),
    dialog.getByRole('button', { name: 'Upload Excel' }).click(),
  ])
  await chooser.setFiles({
    name: 'traffic.xlsx',
    mimeType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    buffer: Buffer.from(
      workbook([
        ['Channel', 'Sessions'],
        ['Email', '31'],
      ]),
    ),
  })
  await dialog.getByRole('button', { name: 'Replace draft' }).click()

  await expect(dialog.getByLabel('Sessions, record 1')).toHaveValue('31')

  await dialog.getByRole('button', { name: 'Save data' }).click()
  const table = page.frameLocator('iframe').getByRole('table', { name: 'Traffic sources' })

  await expect(table.getByRole('row', { name: 'Email 31' })).toBeVisible()
})
