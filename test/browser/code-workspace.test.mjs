import { readFile } from 'node:fs/promises'
import { expect, test } from '../helpers/browser-coverage.mjs'
import { downloadProjectJson, downloadWebExport, importJson } from '../helpers/project-files.mjs'
import { buildVueAssets, openExport } from '../helpers/web-export.mjs'

test('a Code workspace switches files and stays together in the Builder and web exports', async ({
  page,
  context,
  baseURL,
}, testInfo) => {
  await page.goto('/')

  const library = page.getByRole('region', { name: 'Library', exact: true })
  await library.getByRole('button', { name: 'Elements', exact: true }).click()
  await library.getByRole('searchbox', { name: 'Search library' }).fill('Code workspace')
  const addWorkspace = library.getByRole('button', { name: 'Add Code workspace' })
  await expect(addWorkspace).toBeVisible()
  await addWorkspace.click()

  const properties = page.getByRole('region', { name: 'Properties', exact: true })
  const fileList = [
    { path: 'src/main.ts', text: 'const ready = true\n', language: 'typescript' },
    { path: 'scripts/start.sh', text: 'npm run dev\n', language: 'bash' },
  ]
  await expect(properties.getByRole('textbox', { name: 'Files (JSON)' })).toHaveCount(0)
  await expect(properties.getByText('Project files', { exact: true })).toBeVisible()
  await properties.getByRole('button', { name: 'Edit files', exact: true }).click({ timeout: 3000 })
  const dialog = page.getByRole('dialog', { name: 'Edit files' })
  const editFile = dialog.getByRole('combobox', { name: 'File to edit' })
  const path = dialog.getByRole('textbox', { name: 'File path' })
  const code = dialog.getByRole('textbox', { name: 'Code', exact: true })
  const language = dialog.getByRole('combobox', { name: 'Language' })
  const openFirst = dialog.getByRole('combobox', { name: 'File to open first' })
  const saveFiles = dialog.getByRole('button', { name: 'Save files' })

  await code.fill(fileList[0].text)
  await editFile.selectOption({ label: 'README.md' })
  await dialog.getByRole('button', { name: 'Remove file' }).click()
  await dialog.getByRole('button', { name: 'Add file' }).click()
  await expect(path).toBeFocused()
  await path.fill(fileList[0].path)
  await saveFiles.click()
  await expect(dialog.getByRole('alert')).toContainText('already exists')
  await path.fill(fileList[1].path)
  await code.fill(fileList[1].text)
  await language.selectOption(fileList[1].language)
  await openFirst.selectOption({ label: fileList[1].path })
  await saveFiles.click()

  const canvas = page.frameLocator('iframe[title="Page canvas"]')
  const visibleCanvasCode = canvas.locator('.ui-code-workspace code:visible')
  await expect(visibleCanvasCode).toHaveText('npm run dev')
  await page.getByRole('button', { name: 'Undo', exact: true }).click()
  await expect(visibleCanvasCode).toHaveText('export const appName = "My app"')
  await page.getByRole('button', { name: 'Redo', exact: true }).click()
  await expect(visibleCanvasCode).toHaveText('npm run dev')

  await properties.getByRole('button', { name: 'Edit files', exact: true }).click()
  await expect(path).toHaveValue(fileList[1].path)
  await openFirst.selectOption({ label: fileList[0].path })
  await saveFiles.click()

  const saved = await downloadProjectJson(page)
  await importJson(page, await readFile(await saved.path(), 'utf8'))

  await expect(canvas.locator('.ui-code-workspace code:visible')).toHaveText('const ready = true')

  async function switchFile(view) {
    const workspace = view.locator('.ui-code-workspace')
    const visibleCode = workspace.locator('code:visible')
    const otherFile = workspace.getByRole('button', { name: 'start.sh', exact: true })

    await expect(visibleCode).toHaveText('const ready = true')
    await otherFile.focus()
    await otherFile.press('Enter')
    await expect(otherFile).toHaveAttribute('aria-current', 'true')
    await expect(visibleCode).toHaveText('npm run dev')
    expect(await visibleCode.textContent()).toBe(fileList[1].text)
  }

  await page.getByRole('button', { name: 'Preview', exact: true }).click()
  await switchFile(page.frameLocator('iframe[title="Website preview"]'))
  await page.getByRole('button', { name: 'Back to editor' }).click()

  const html = await downloadWebExport(page, /HTML website/)
  const vue = await downloadWebExport(page, /Vue source/)
  const vueSite = await buildVueAssets(vue, testInfo.outputPath('code-workspace-vue'))

  for (const files of [html, vueSite]) {
    const output = await context.newPage()
    await openExport(output, baseURL, files)
    await switchFile(output)

    const workspace = output.locator('.ui-code-workspace')
    const filesToggle = workspace.getByRole('button', { name: 'Files', exact: true })
    const mainFile = workspace.getByRole('button', { name: 'main.ts', exact: true })
    const visibleCode = workspace.locator('code:visible')

    await expect(filesToggle).toBeHidden()
    await output.setViewportSize({ width: 390, height: 844 })

    await expect(filesToggle).toHaveAttribute('aria-expanded', 'false')
    await expect(mainFile).toBeHidden()
    await expect(visibleCode).toHaveText('npm run dev')

    await filesToggle.press('Enter')
    await expect(filesToggle).toHaveAttribute('aria-expanded', 'true')
    await mainFile.press('Enter')
    await expect(visibleCode).toHaveText('const ready = true')
    await expect(filesToggle).toHaveAttribute('aria-expanded', 'false')
    await expect(filesToggle).toBeFocused()
    await expect(mainFile).toBeHidden()

    await filesToggle.click()
    await expect(mainFile).toHaveAttribute('aria-current', 'true')
    await filesToggle.click()
    await expect(filesToggle).toHaveAttribute('aria-expanded', 'false')
    await expect(visibleCode).toHaveText('const ready = true')

    const browserFits = await output.evaluate(
      () => globalThis.document.documentElement.scrollWidth <= globalThis.innerWidth,
    )
    expect(browserFits).toBe(true)

    await output.setViewportSize({ width: 1440, height: 900 })
    await expect(filesToggle).toBeHidden()
    await expect(mainFile).toHaveAttribute('aria-current', 'true')
    await output.close()
  }
})
