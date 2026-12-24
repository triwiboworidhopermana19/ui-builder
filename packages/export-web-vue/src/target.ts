import type { WebExportTarget } from '@ui-builder/export-web-shared'

export const vueTarget: WebExportTarget = {
  pageHref: (_, to) => '#/' + to.slug,
  assetHref: (_, file) => './' + file,
  publicPrefix: 'public/',
  pruneUnusedAssets: true,
}
