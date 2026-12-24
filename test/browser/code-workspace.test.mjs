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
  await library.getByRole('searchbox', { name: 'Search library' }).fill('Code workspace')
  const addWorkspace = library.getByRole('button', { name: 'Add Code workspace' })
  await expect(addWorkspace).toBeVisible()
  await addWorkspace.click()

  const properties = page.getByRole('region', { name: 'Properties', exact: true })
  const fileList = [
    { path: 'src/main.ts', text: 'const ready = true\n', language: 'typescript' },
    { path: 'scripts/start.sh', text: 'npm run dev\n', language: 'bash' },
  ]
  await properties.getByRole('textbox', { name: 'Files (JSON)' }).fill(JSON.stringify(fileList))

  const saved = await downloadProjectJson(page)
  await importJson(page, await readFile(await saved.path(), 'utf8'))

  const canvas = page.frameLocator('iframe[title="Page canvas"]')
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
