import { readFile } from 'node:fs/promises'
import { expect, test } from '../helpers/browser-coverage.mjs'
import { addDocumentationEditor } from '../../scripts/build-docs-editor.mjs'
import { openExport } from '../helpers/web-export.mjs'

test('the technical guide uses the published presentation in the editable canvas', async ({
  page,
  baseURL,
}) => {
  const project = await readFile(
    new URL('../../public/examples/ui-builder-guide.json', import.meta.url),
    'utf8',
  )
  const files = { 'builder/technical-docs.json': project }

  await addDocumentationEditor(files)
  await openExport(page, baseURL, files, 'builder/index.html?project=technical-docs')

  await expect(page.getByRole('combobox', { name: 'Page' })).toHaveValue('home')

  const canvas = page.frameLocator('iframe[title="Page canvas"]')
  await expect(canvas.locator('[data-anchor="docs-article"]')).toHaveCSS(
    'font-family',
    /Source Sans 3/,
  )
  await expect(canvas.getByRole('searchbox', { name: 'Find a chapter' })).toBeVisible()
  await expect(canvas.getByRole('region', { name: 'Live example' }).first()).toBeVisible()

  const heading = canvas.getByRole('heading', { name: 'Build a page with UI Builder' })
  await heading.click()
  await page
    .getByRole('textbox', { name: 'Text', exact: true })
    .fill('Compose a page with UI Builder')
  await expect(
    canvas.getByRole('heading', { name: 'Compose a page with UI Builder' }),
  ).toBeVisible()

  await page.getByRole('button', { name: 'Mobile', exact: true }).click()
  await canvas.getByRole('button', { name: 'Open menu' }).click()
  await expect(canvas.getByRole('dialog', { name: 'Sidebar' })).toBeVisible()
  await canvas.getByRole('button', { name: 'Close sidebar' }).click()

  await page.getByRole('button', { name: 'Desktop', exact: true }).click()

  await page.getByRole('button', { name: 'Preview', exact: true }).click()

  const preview = page.frameLocator('iframe[title="Website preview"]')
  const search = preview.getByRole('searchbox', { name: 'Find a chapter' })
  await expect(search).toBeVisible()
  await expect(
    preview.getByRole('heading', { name: 'Compose a page with UI Builder' }),
  ).toBeVisible()
  await expect(preview.getByRole('region', { name: 'Live example' }).first()).toBeVisible()
  await search.fill('build a custom component')
  await search.press('Enter')

  await expect(preview.getByRole('heading', { name: 'Build a custom component' })).toBeVisible()
  await expect(preview.getByRole('searchbox', { name: 'Find a chapter' })).toHaveCount(1)
  await expect(preview.locator('.docs-inline-code').first()).toHaveCSS('font-family', /Geist Mono/)
})
