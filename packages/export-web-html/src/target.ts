import { relativeFile } from '@ui-builder/codegen'
import type { WebExportTarget } from '@ui-builder/export-web-shared'
import { htmlPageEntry } from './manifest.ts'

export const htmlTarget: WebExportTarget = {
  pageHref: (from, to) => relativeFile(from.file, htmlPageEntry(to)),
  assetHref: (page, file) => relativeFile(page.file, file),
  publicPrefix: '',
  pruneUnusedAssets: true,
}
