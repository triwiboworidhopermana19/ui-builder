import { expect, test as base } from '@playwright/test'
import { randomUUID } from 'node:crypto'
import { mkdir, writeFile } from 'node:fs/promises'
import { join } from 'node:path'

const coverageDirectory = process.env.UI_BUILDER_BROWSER_COVERAGE_DIR

function isAppScript({ url, source }, appAssets) {
  const script = URL.parse(url)
  return (
    script?.origin === appAssets.origin &&
    script.pathname.startsWith(appAssets.pathname) &&
    script.pathname.endsWith('.js') &&
    source?.includes('\n//# sourceMappingURL=data:')
  )
}

export { expect }

export const test = coverageDirectory
  ? base.extend({
      page: async ({ page, baseURL }, use) => {
        const appAssets = new URL('/assets/', baseURL)
        await page.coverage.startJSCoverage({ resetOnNavigation: false })

        try {
          await use(page)
        } finally {
          const entries = await page.coverage.stopJSCoverage()
          const appEntries = entries.filter((entry) => isAppScript(entry, appAssets))

          if (appEntries.length) {
            await mkdir(coverageDirectory, { recursive: true })
            await writeFile(
              join(coverageDirectory, `${randomUUID()}.json`),
              JSON.stringify(appEntries),
            )
          }
        }
      },
    })
  : base
