import { readFile } from 'node:fs/promises'
import { expect, test } from '../helpers/browser-coverage.mjs'
import { downloadProjectJson, downloadWebExport, importJson } from '../helpers/project-files.mjs'
import { buildVueAssets, openExport } from '../helpers/web-export.mjs'

test('a File tree preserves authored paths and collapses folders in both web exports', async ({
  page,
  context,
  baseURL,
}, testInfo) => {
  await page.goto('/')

  const library = page.getByRole('region', { name: 'Library', exact: true })
  await library.getByRole('button', { name: 'Elements', exact: true }).click()
  await library.getByRole('searchbox', { name: 'Search library' }).fill('File tree')
  await library.getByRole('button', { name: 'Add File tree' }).click()

  const properties = page.getByRole('region', { name: 'Properties', exact: true })
  const paths = 'src/features/editor/host-extensions.ts\nsrc/App.vue\npublic/\nREADME <draft>.md'
  await properties.getByRole('textbox', { name: /Paths/ }).fill(paths)
  await properties
    .getByRole('textbox', { name: 'Highlight path' })
    .fill('src/features/editor/host-extensions.ts')

  const canvas = page.frameLocator('iframe[title="Page canvas"]')
  const highlightedFile = '[aria-current="location"].ui-file-tree-row'
  await expect(canvas.locator(highlightedFile)).toHaveText('host-extensions.ts')

  const saved = await downloadProjectJson(page)
  await importJson(page, await readFile(await saved.path(), 'utf8'))
  await expect(canvas.locator(highlightedFile)).toHaveText('host-extensions.ts')

  const html = await downloadWebExport(page, /HTML website/)
  const vue = await downloadWebExport(page, /Vue source/)
  const vueSite = await buildVueAssets(vue, testInfo.outputPath('file-tree-vue'))

  for (const files of [html, vueSite]) {
    const output = await context.newPage()
    await openExport(output, baseURL, files)

    const file = output.locator(highlightedFile)
    const folder = output.locator('summary').filter({ hasText: /^features$/ })
    await expect(file).toHaveText('host-extensions.ts')
    await folder.click()
    await expect(file).toBeHidden()
    await folder.focus()
    await folder.press('Enter')
    await expect(file).toBeVisible()
    await expect(output.getByText('public', { exact: true })).toBeVisible()
    await expect(output.getByText('README <draft>.md', { exact: true })).toBeVisible()
    await output.close()
  }
})
