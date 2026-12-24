import { readFile } from 'node:fs/promises'
import { expect, test } from '../helpers/browser-coverage.mjs'
import { buildDocumentationShell } from '../../scripts/build-docs-shell.mjs'
import { openExport } from '../helpers/web-export.mjs'

test('the documentation sidebar filters chapters and opens the first match by keyboard', async ({
  page,
  baseURL,
}) => {
  const files = {
    'index.html': `<!doctype html>
      <html lang="en">
        <head>
          <link rel="stylesheet" href="./documentation.css">
          <script src="./documentation-shell.js"></script>
        </head>
        <body>
          <main data-export-page="home">
            <div data-anchor="docs-layout" style="display:grid">
              <nav data-anchor="docs-nav" aria-label="Chapters">
                <button type="button" class="mobile-navigation-toggle">Open menu</button>
                <div data-mobile-navigation-links>
                  <a href="./index.html">UI Builder docs</a>
                  <div class="container">
                    <h2 class="heading">Component system</h2>
                    <a href="./library.html">Components and blocks</a>
                  </div>
                  <div class="container">
                    <h2 class="heading">Rendering and delivery</h2>
                    <a href="./export.html">Export a website</a>
                  </div>
                </div>
              </nav>
              <article data-anchor="docs-article"><h1>Documentation</h1></article>
            </div>
          </main>
        </body>
      </html>`,
    'export.html': '<!doctype html><html lang="en"><body><h1>Export a website</h1></body></html>',
    'documentation.css': await readFile(
      new URL('../../docs/site/documentation.css', import.meta.url),
    ),
    'documentation-shell.js': await buildDocumentationShell(),
  }

  await openExport(page, baseURL, files)

  const search = page.getByRole('searchbox', { name: 'Find a chapter' })
  const chapter = page.getByRole('link', { name: 'Components and blocks' })

  await expect(search).toBeVisible()
  await expect(page.getByRole('link', { name: 'Upstream source' })).toHaveCount(0)
  await page.keyboard.press('/')
  await expect(search).toBeFocused()

  await search.fill('rendering export')
  await expect(chapter).toBeHidden()
  await expect(page.getByRole('heading', { name: 'Component system' })).toBeHidden()
  await expect(page.getByRole('status')).toHaveText('1 chapter found.')

  await search.press('Escape')
  await expect(search).toHaveValue('')
  await expect(chapter).toBeVisible()

  await search.fill('nonexistent')
  await expect(page.getByRole('status')).toHaveText('No chapters found.')
  await page.getByRole('button', { name: 'Clear chapter search' }).click()
  await expect(search).toBeFocused()
  await expect(chapter).toBeVisible()

  await search.fill('export')
  await search.press('Enter')
  await expect(page.getByRole('heading', { name: 'Export a website' })).toBeVisible()
})
