import { readFile } from 'node:fs/promises'
import { expect } from '@playwright/test'
import { serializeProject } from '@ui-builder/project-preset'
import { unzipSync } from 'fflate'

export async function importJson(page, contents, name = 'project.json') {
  const [chooser] = await Promise.all([
    page.waitForEvent('filechooser'),
    page.getByRole('button', { name: 'Import JSON' }).click(),
  ])

  await chooser.setFiles({
    name,
    mimeType: 'application/json',
    buffer: Buffer.from(contents),
  })
}

export function importProject(page, project, name) {
  return importJson(page, serializeProject(project), name)
}

async function selectExportFormat(page, format) {
  await page.getByRole('button', { name: 'Export', exact: true }).click()
  const dialog = page.getByRole('dialog', { name: 'Export project' })
  await dialog.getByRole('radio', { name: format }).check()

  return dialog
}

async function downloadFile(page, dialog, name) {
  const [download] = await Promise.all([
    page.waitForEvent('download'),
    dialog.getByRole('button', { name }).click(),
  ])

  await expect(dialog).toBeHidden()

  return download
}

export async function downloadProjectJson(page) {
  const [download] = await Promise.all([
    page.waitForEvent('download'),
    page.getByRole('button', { name: 'Save project JSON' }).click(),
  ])

  return download
}

export async function downloadWebExport(page, format) {
  const dialog = await selectExportFormat(page, format)

  await dialog.getByRole('button', { name: 'Prepare export' }).click()

  const download = await downloadFile(page, dialog, 'Download ZIP')

  return unzipSync(await readFile(await download.path()))
}
