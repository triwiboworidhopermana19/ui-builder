import { readFile } from 'node:fs/promises'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'
import { expect, test } from '../helpers/browser-coverage.mjs'
import { addDocumentationEditor } from '../../scripts/build-docs-editor.mjs'
import { addDocumentationPlaygrounds } from '../../scripts/build-docs-playground.mjs'
import {
  buildDocumentationShell,
  renderDocumentationCode,
} from '../../scripts/build-docs-shell.mjs'
import { downloadProjectJson } from '../helpers/project-files.mjs'
import { openExport, writeExportFiles } from '../helpers/web-export.mjs'

test('a standalone documentation page shows read-only source and an interactive preview', async ({
  page,
}, testInfo) => {
  const files = {
    'index.html':
      '<!doctype html><html><head></head><body><section style="display:grid" data-anchor="example-intro"></section></body></html>',
    'chapter.html': '<!doctype html><html><head></head><body><h1>Chapter</h1></body></html>',
  }

  await addDocumentationPlaygrounds(files)

  expect(files['chapter.html']).not.toContain('playground.js')

  let copiedSource = ''
  await page.exposeFunction('captureDocsClipboard', (source) => {
    copiedSource = source
  })
  await page.addInitScript(() => {
    Object.defineProperty(globalThis.navigator, 'clipboard', {
      value: { writeText: globalThis.captureDocsClipboard },
    })
  })

  const root = await writeExportFiles(files, testInfo.outputPath('documentation'))
  await page.goto(pathToFileURL(join(root, 'index.html')).href)

  const frame = page.getByTitle('Example preview')
  const preview = frame.contentFrame()
  const heading = preview.getByRole('heading', { level: 1 })

  await expect(heading).toHaveText('Hello, UI Builder')
  await expect.poll(() => frame.evaluate((element) => element.clientHeight)).toBeLessThan(304)
  const closedHeight = await frame.evaluate((element) => element.clientHeight)

  await preview.getByText('What is a layer?', { exact: true }).click()
  const answer = preview.getByText('A layer stores a component key and its properties.')
  await expect(answer).toBeVisible()
  await expect
    .poll(() => frame.evaluate((element) => element.clientHeight))
    .toBeGreaterThan(closedHeight)

  await page.getByRole('button', { name: 'Source', exact: true }).click()
  await page.setViewportSize({ width: 390, height: 844 })

  const source = page.getByRole('region', { name: 'Builder JSON source' })
  await expect(source).toBeVisible()
  await expect(page.locator('textarea, [contenteditable]')).toHaveCount(0)
  expect(JSON.parse(await source.textContent()).nodes[0].props.text).toBe('Hello, UI Builder')
  const fitsViewport = await page.evaluate(
    () => globalThis.document.documentElement.scrollWidth <= globalThis.innerWidth,
  )
  expect(fitsViewport).toBe(true)

  await page.getByRole('button', { name: 'Copy JSON' }).click()

  await expect(page.getByRole('status')).toHaveText('JSON copied.')
  expect(copiedSource).toBe(await source.textContent())

  await page.getByRole('button', { name: 'Preview', exact: true }).click()

  await expect(heading).toHaveText('Hello, UI Builder')
  await expect(answer).toBeVisible()
})

test('preview links open the matching page in the same example', async ({ page }, testInfo) => {
  const files = {
    'index.html':
      '<!doctype html><html><head></head><body><section data-anchor="example-editor"></section></body></html>',
  }

  await addDocumentationPlaygrounds(files)

  const root = await writeExportFiles(files, testInfo.outputPath('preview-navigation'))
  await page.goto(pathToFileURL(join(root, 'index.html')).href)

  const preview = page.frameLocator('iframe[title="Example preview"]')

  await preview.getByRole('link', { name: 'Explore our work' }).click()

  await expect(preview.getByRole('heading', { name: 'Our work', exact: true })).toBeVisible()
  await expect(page.getByRole('combobox', { name: 'Page' })).toHaveValue('work')
})

test('the Commerce example renders two cards from the same catalog record', async ({
  page,
}, testInfo) => {
  const files = {
    'index.html':
      '<!doctype html><html><head></head><body><section data-anchor="example-catalog"></section></body></html>',
  }

  await addDocumentationPlaygrounds(files)

  const root = await writeExportFiles(files, testInfo.outputPath('commerce-example'))
  await page.goto(pathToFileURL(join(root, 'index.html')).href)

  const preview = page.frameLocator('iframe[title="Example preview"]')
  const product = preview.getByRole('heading', { name: 'Studio Mug', exact: true })

  await expect(preview.getByRole('heading', { name: 'Featured product' })).toBeVisible()
  await expect(product).toBeVisible()

  await page.getByRole('combobox', { name: 'Page' }).selectOption('catalog')

  await expect(preview.getByRole('heading', { name: 'Catalog', exact: true })).toBeVisible()
  await expect(product).toBeVisible()
  await expect(preview.getByText('$24.00', { exact: true })).toBeVisible()
})

test('the documentation editor changes and resets an example without changing its source', async ({
  page,
  baseURL,
}) => {
  const files = {
    'index.html':
      '<!doctype html><html><head></head><body><section data-anchor="example-editor"></section></body></html>',
  }

  await page.setViewportSize({ width: 1280, height: 800 })
  await addDocumentationPlaygrounds(files)
  await addDocumentationEditor(files)
  await openExport(page, baseURL, files)
  await page.getByRole('button', { name: 'Try in Builder' }).click()

  const dialog = page.getByRole('dialog', { name: 'UI Builder playground' })
  const workspace = dialog.frameLocator('iframe[title="Builder workspace"]')
  const canvas = workspace.frameLocator('iframe[title="Page canvas"]')
  const heading = canvas.getByRole('heading', { level: 1 })
  const headingLayer = workspace.locator('[data-layer-row="studio-title"]')

  await expect(headingLayer).toHaveCSS('border-top-color', 'rgba(0, 0, 0, 0)')
  await expect(heading).toHaveText('Make room for good ideas.')
  await headingLayer.getByRole('button', { name: /Hero heading/ }).click()

  const properties = workspace.getByRole('region', { name: 'Properties' })
  await properties.getByRole('textbox', { name: 'Text', exact: true }).fill('An edited heading')
  await expect(heading).toHaveText('An edited heading')

  await properties.getByRole('button', { name: 'Delete layer' }).click()
  await expect(heading).toHaveCount(0)
  await workspace.getByRole('button', { name: 'Undo', exact: true }).click()
  await expect(heading).toHaveText('An edited heading')

  const mobile = workspace.getByRole('button', { name: 'Mobile', exact: true })
  await mobile.click()
  await expect(mobile).toHaveAttribute('aria-pressed', 'true')

  await dialog.getByRole('button', { name: 'Reset example' }).click()
  await expect(heading).toHaveText('Make room for good ideas.')

  await dialog.getByRole('button', { name: 'Close editor' }).click()
  await page.getByRole('button', { name: 'Source', exact: true }).click()

  const source = page.getByRole('region', { name: 'Builder JSON source' })
  await expect(source).toContainText('Make room for good ideas.')
  await expect(source).not.toContainText('An edited heading')
})

test('the code panel preserves whitespace and renders source as text', async ({
  page,
}, testInfo) => {
  const files = {
    'index.html':
      '<!doctype html><html><head></head><body><section data-anchor="example-code-panel"></section></body></html>',
  }

  await addDocumentationPlaygrounds(files)

  const root = await writeExportFiles(files, testInfo.outputPath('code-panel-example'))
  await page.goto(pathToFileURL(join(root, 'index.html')).href)

  const preview = page.frameLocator('iframe[title="Example preview"]')
  const code = preview.locator('pre > code')

  await expect(preview.getByText('Vue template', { exact: true })).toBeVisible()
  await expect(code.locator('.token.tag').first()).toBeVisible()
  expect(await code.textContent()).toBe('<template>\n  <h1>Hello, Builder</h1>\n</template>')
  await expect(preview.getByRole('heading')).toHaveCount(0)
})

test('the configured editor shows only the requested panel tabs', async ({ page, baseURL }) => {
  const files = {
    'index.html':
      '<!doctype html><html><head></head><body><section data-anchor="example-panels"></section></body></html>',
  }

  await addDocumentationPlaygrounds(files)
  await addDocumentationEditor(files)
  await openExport(page, baseURL, files)
  await page.getByRole('button', { name: 'Try in Builder' }).click()

  const workspace = page.frameLocator('iframe[title="Builder workspace"]')
  const tabs = workspace.getByRole('group', { name: 'Workspace panels' })

  await expect(tabs.getByRole('button', { name: 'Page layers' })).toHaveAttribute(
    'aria-pressed',
    'true',
  )
  await expect(tabs.getByRole('button', { name: 'Reuse' })).toHaveCount(0)
  await tabs.getByRole('button', { name: 'Components' }).click()
  await expect(workspace.getByRole('region', { name: 'Library', exact: true })).toBeVisible()
})

test('Library guide links focus the matching insert action in the live editor', async ({
  page,
  baseURL,
}) => {
  const files = {
    'index.html': `<!doctype html><html><head><meta charset="utf-8">
      <script src="./documentation-shell.js"></script></head><body>
      <article data-anchor="docs-article">
        <section data-anchor="example-library">
          <p class="copy">Try adding a [Code panel](builder:example-library/code-panel) or an [FAQ section](builder:example-library/faq-section).</p>
        </section>
      </article>
    </body></html>`,
    'documentation-shell.js': await buildDocumentationShell(),
  }

  await addDocumentationPlaygrounds(files)
  await addDocumentationEditor(files)
  await openExport(page, baseURL, files)

  await expect(page.getByRole('button', { name: 'Try in Builder' })).toBeVisible()
  await expect(page.locator('.docs-guide-links')).toHaveCount(0)
  await page.getByRole('link', { name: 'Code panel', exact: true }).click()
  await expect(page).toHaveURL(/\/builder\/index\.html\?example=example-library&focus=code-panel$/)

  const library = page.getByRole('region', { name: 'Library', exact: true })
  const codePanel = library.getByRole('button', { name: 'Add Code panel' })
  await expect(codePanel).toBeFocused()
  await expect(codePanel).toHaveAttribute('data-library-highlight', 'true')

  const canvas = page.frameLocator('iframe[title="Page canvas"]')
  const codePanels = canvas.locator('.ui-code-panel')
  await expect(codePanels).toHaveCount(1)

  await page.keyboard.press('Enter')
  await expect(codePanels).toHaveCount(2)
  await page.getByRole('button', { name: 'Undo', exact: true }).click()
  await expect(codePanels).toHaveCount(1)

  await page.goBack()
  await page.setViewportSize({ width: 390, height: 844 })
  await page.getByRole('link', { name: 'FAQ section', exact: true }).click()

  const faq = library.getByRole('button', { name: 'Add FAQ section' })
  await expect(library.getByRole('button', { name: 'Blocks', exact: true })).toHaveAttribute(
    'aria-pressed',
    'true',
  )
  await expect(faq).toBeFocused()
  await expect(faq).toBeInViewport()
  await expect(faq).toHaveAttribute('data-library-highlight', 'true')
})

test('the Stock notice guide lets readers insert, edit, and save a registered component', async ({
  page,
  baseURL,
}) => {
  const files = {
    'index.html': `<!doctype html><html><head><meta charset="utf-8">
      <script src="./documentation-shell.js"></script></head><body>
      <article data-anchor="docs-article">
        <section data-anchor="example-inventory">
          <p class="copy">[Find Stock notice in Library](builder:example-inventory/stock-notice).</p>
        </section>
      </article>
    </body></html>`,
    'documentation-shell.js': await buildDocumentationShell(),
  }

  await addDocumentationPlaygrounds(files)
  await addDocumentationEditor(files)
  await openExport(page, baseURL, files)
  await page.getByRole('link', { name: 'Find Stock notice in Library' }).click()

  const library = page.getByRole('region', { name: 'Library', exact: true })
  const addNotice = library.getByRole('button', { name: 'Add Stock notice', exact: true })

  await expect(library.getByRole('button', { name: 'Elements', exact: true })).toHaveAttribute(
    'aria-pressed',
    'true',
  )
  await expect(addNotice).toBeFocused()
  await addNotice.click()

  const properties = page.getByRole('region', { name: 'Properties', exact: true })
  const message = properties.getByRole('textbox', { name: 'Message', exact: true })
  const canvas = page.frameLocator('iframe[title="Page canvas"]')
  const editedMessage = 'Back in stock this Friday'

  await expect(properties.getByRole('button', { name: 'Content', exact: true })).toHaveAttribute(
    'aria-pressed',
    'true',
  )
  await expect(message).toHaveValue('Ready to ship')
  await expect(canvas.getByText('Ready to ship', { exact: true })).toBeVisible()
  await message.fill(editedMessage)
  await expect(canvas.getByText(editedMessage, { exact: true })).toBeVisible()

  const download = await downloadProjectJson(page)
  const saved = JSON.parse(await readFile(await download.path(), 'utf8'))
  const savedPage = saved.pages.find(({ id }) => id === saved.homePageId)

  expect(savedPage.nodes).toContainEqual(
    expect.objectContaining({
      type: 'inventory/stock-notice',
      props: expect.objectContaining({ text: editedMessage }),
    }),
  )
})

test('inline Stock notice links open and highlight each field in the Builder', async ({
  page,
  baseURL,
}) => {
  const files = {
    'index.html': `<!doctype html><html><head><meta charset="utf-8">
      <script src="./documentation-shell.js"></script></head><body>
      <section data-anchor="example-inventory"></section>
      <article data-anchor="docs-article">
        <ol>
          <li>Open [Library → Elements](builder:example-inventory/stock-notice).</li>
          <li>In [Properties → Content](builder:example-inventory/stock-message), change Message.</li>
        </ol>
        <p class="copy">
          Use [Component options → Low stock](builder:example-inventory/stock-low)
          and [Content → Photo](builder:example-inventory/stock-photo).
        </p>
      </article>
    </body></html>`,
    'documentation-shell.js': await buildDocumentationShell(),
  }

  await addDocumentationPlaygrounds(files)
  await addDocumentationEditor(files)
  await openExport(page, baseURL, files)

  await expect(page.getByRole('link', { name: 'Library → Elements', exact: true })).toHaveAttribute(
    'href',
    /example=example-inventory&focus=stock-notice$/,
  )
  await expect(
    page.getByRole('link', { name: 'Properties → Content', exact: true }),
  ).toHaveAttribute('href', /example=example-inventory&focus=stock-message$/)
  await page.getByRole('link', { name: 'Component options → Low stock', exact: true }).click()

  const lowStock = page.getByRole('checkbox', { name: 'Low stock', exact: true })
  await expect(lowStock).toBeChecked()
  await expect(lowStock).toBeFocused()
  await expect(lowStock).toHaveAttribute('data-guide-highlight', 'true')

  await page.goBack()
  await page.setViewportSize({ width: 390, height: 844 })
  await page.getByRole('link', { name: 'Content → Photo', exact: true }).click()

  const photo = page.getByRole('textbox', { name: 'Photo', exact: true })
  await expect(photo).toBeFocused()
  await expect(photo).toBeInViewport()
  await expect(photo).toHaveAttribute('data-guide-highlight', 'true')
})

test('walkthrough links open a guided editor at the named control', async ({ page, baseURL }) => {
  const files = {
    'index.html': `<!doctype html><html><head><meta charset="utf-8">
      <script src="./documentation-shell.js"></script></head><body>
      <section data-anchor="example-editor"></section>
      <article data-anchor="docs-article">
        <ol>
          <li>In [Properties → Content](builder:example-editor/hero-heading), replace the heading.</li>
          <li>Open [Library → Blocks](builder:example-editor/faq-section). Add the FAQ section.</li>
          <li>Choose [Preview](builder:example-editor/website-preview) to test the link.</li>
        </ol>
      </article>
    </body></html>`,
    'documentation-shell.js': await buildDocumentationShell(),
  }

  await addDocumentationPlaygrounds(files)
  await addDocumentationEditor(files)
  await openExport(page, baseURL, files)

  const example = page.getByRole('region', { name: 'Live example' })
  await expect(example.getByRole('button', { name: 'Try in Builder' })).toBeVisible()
  await expect(page.locator('.docs-guide-links')).toHaveCount(0)
  await expect(page.getByRole('link', { name: 'Preview', exact: true })).toHaveAttribute(
    'href',
    /focus=website-preview$/,
  )

  await page.setViewportSize({ width: 390, height: 844 })
  await page.getByRole('link', { name: 'Properties → Content', exact: true }).click()
  await expect(page.getByRole('note', { name: 'Editor guide' })).toContainText(
    'Replace the hero heading',
  )
  const properties = page.getByRole('region', { name: 'Properties', exact: true })
  const mobileWorkspace = page.getByRole('group', { name: 'Mobile workspace', exact: true })
  await expect(mobileWorkspace.getByRole('button', { name: 'Properties' })).toHaveAttribute(
    'aria-pressed',
    'true',
  )
  await expect(page.getByRole('region', { name: 'Canvas', exact: true })).toBeHidden()
  await expect(properties.getByRole('button', { name: 'Content', exact: true })).toHaveAttribute(
    'aria-pressed',
    'true',
  )
  const textField = properties.getByRole('textbox', { name: 'Text', exact: true })
  await expect(textField).toBeFocused()
  await expect(textField).toBeInViewport()
  const editorFits = await page.evaluate(
    () => globalThis.document.documentElement.scrollWidth <= globalThis.innerWidth,
  )
  expect(editorFits).toBe(true)

  await page.goBack()
  await page.getByRole('link', { name: 'Library → Blocks', exact: true }).click()
  await expect(page.getByRole('note', { name: 'Editor guide' })).toContainText('Add FAQ section')
  await expect(mobileWorkspace.getByRole('button', { name: 'Project' })).toHaveAttribute(
    'aria-pressed',
    'true',
  )
  const library = page.getByRole('region', { name: 'Library', exact: true })
  await expect(library.getByRole('button', { name: 'Blocks', exact: true })).toHaveAttribute(
    'aria-pressed',
    'true',
  )
  await expect(library.getByRole('button', { name: 'Add FAQ section' })).toBeFocused()
})

test('prose on a chapter without a playground formats code and links to Builder destinations', async ({
  page,
  baseURL,
}) => {
  const files = {
    'index.html': renderDocumentationCode(`<!doctype html><html><head><meta charset="utf-8">
      <script src="./documentation-shell.js"></script></head><body>
      <article data-anchor="docs-article">
        <p class="copy">Use \`inventoryDefinition\` and \`loadRuntime\` with \`inventory/stock-notice\`.</p>
        <p class="copy">Use [Export → Project checks](builder:example-export/project-checks).
          Open [Reuse → Components](builder:example-shared/reuse-components).
          Toggle [Skeleton loader](builder:example-responsive/skeleton-loader).</p>
        <pre>\`Leave this code block as written\`</pre>
      </article>
    </body></html>`),
    'documentation-shell.js': await buildDocumentationShell(),
  }

  await addDocumentationEditor(files)
  await openExport(page, baseURL, files)

  expect(files['index.html']).toContain('<code class="docs-inline-code">inventoryDefinition</code>')
  await expect(page.locator('p code')).toHaveText([
    'inventoryDefinition',
    'loadRuntime',
    'inventory/stock-notice',
  ])
  await expect(page.locator('pre')).toHaveText(/`Leave this code block as written`/)

  await page.getByRole('link', { name: 'Export → Project checks', exact: true }).click()
  const dialog = page.getByRole('dialog', { name: 'Export project' })
  await expect(dialog.getByRole('heading', { name: 'Project checks' })).toBeFocused()

  await page.goBack()
  await page.getByRole('link', { name: 'Reuse → Components', exact: true }).click()
  const components = page.getByRole('region', { name: 'Components', exact: true })
  await expect(components.getByRole('heading', { name: 'Components' })).toBeFocused()
  await expect(components.getByRole('button', { name: 'Add Service card' })).toBeVisible()

  await page.goBack()
  await page.getByRole('link', { name: 'Skeleton loader', exact: true }).click()
  await expect(page.getByRole('checkbox', { name: 'Skeleton loader', exact: true })).toBeFocused()
})

test('documentation links focus layer properties and toolbar controls without editing the example', async ({
  page,
  baseURL,
}) => {
  const files = {
    'index.html': `<!doctype html><html><head><meta charset="utf-8">
      <script src="./documentation-shell.js"></script></head><body>
      <article data-anchor="docs-article">
        <p class="copy">[Change the destination](builder:example-actions/button-destination).</p>
        <p class="copy">[Wrap long lines](builder:example-code-panel/wrap-lines).</p>
        <p class="copy">[Save project JSON](builder:example-persistence/save-project).</p>
      </article>
    </body></html>`,
    'documentation-shell.js': await buildDocumentationShell(),
  }

  await addDocumentationEditor(files)
  await openExport(page, baseURL, files)

  await page.getByRole('link', { name: 'Change the destination' }).click()

  const properties = page.getByRole('region', { name: 'Properties', exact: true })
  const destination = properties.getByRole('combobox', { name: 'Destination', exact: true })

  await expect(destination).toBeFocused()
  await expect(destination).toHaveAttribute('data-guide-highlight', 'true')
  await expect(destination).toHaveValue('work')
  await expect(properties.getByRole('button', { name: 'Actions' })).toHaveAttribute(
    'aria-pressed',
    'true',
  )

  await page.goBack()
  await page.setViewportSize({ width: 390, height: 844 })
  await page.getByRole('link', { name: 'Wrap long lines' }).click()
  const wrap = properties.getByRole('checkbox', { name: 'Wrap long lines' })
  await expect(wrap).toBeFocused()
  await expect(wrap).toBeInViewport()
  await expect(wrap).not.toBeChecked()

  await page.goBack()
  await page.getByRole('link', { name: 'Save project JSON' }).click()

  const save = page.getByRole('button', { name: 'Save project JSON', exact: true })
  await expect(save).toBeFocused()
  await expect(save).toHaveAttribute('data-guide-highlight', 'true')
  await expect(page.getByRole('button', { name: 'Undo', exact: true })).toHaveAttribute(
    'aria-disabled',
    'true',
  )
})
