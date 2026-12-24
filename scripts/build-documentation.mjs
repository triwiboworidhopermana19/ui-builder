import { createHash } from 'node:crypto'
import { mkdir, readFile, rename, writeFile } from 'node:fs/promises'
import { codeDefinition, codeWebRenderers } from '@ui-builder/code-ui/definition'
import { exportProject } from '@ui-builder/codegen'
import { createExtensionRegistry } from '@ui-builder/core'
import { createHtmlAdapter } from '@ui-builder/export-web-html'
import { runtimeFeatures } from '@ui-builder/export-web-shared'
import { diagnoseProjectNavigation, parseProjectJson } from '@ui-builder/project-preset'
import { strToU8, zipSync } from 'fflate'
import { addDocumentationPlaygrounds } from './build-docs-playground.mjs'
import { addDocumentationEditor } from './build-docs-editor.mjs'
import { buildDocumentationShell, renderDocumentationCode } from './build-docs-shell.mjs'

const sites = new Map([
  ['technical-docs', 'ui-builder-guide.json'],
  ['showcase', 'ui-builder-showcase.json'],
])

const site = process.argv[2]
const source = sites.get(site)

if (!source) {
  throw new Error('Choose technical-docs or showcase.')
}

const publicFolder = new URL('../public/', import.meta.url)
const outputFolder = new URL('../.data/publish/', import.meta.url)
const extensions = createExtensionRegistry([codeDefinition])

function readWebAsset(path) {
  return readFile(
    new URL(import.meta.resolve(`@ui-builder/export-web-shared/assets/${path}`)),
    'utf8',
  )
}

const adapter = createHtmlAdapter({
  extensions: codeWebRenderers,
  async loadRuntime() {
    const styles = await Promise.all([
      readWebAsset('site.css'),
      readWebAsset('storefront-listing.css'),
    ])

    const scripts = await Promise.all(
      ['core', ...runtimeFeatures].map(async (name) => [
        name,
        await readWebAsset(`runtime/${name}.js`),
      ]),
    )

    return { styles: styles.join(''), interactions: Object.fromEntries(scripts) }
  },
})

const contents = await readFile(new URL(`examples/${source}`, publicFolder), 'utf8')
const project = parseProjectJson(contents, extensions)

if (!project) {
  throw new Error(`Invalid Builder project: ${source}`)
}

const navigationIssues = diagnoseProjectNavigation(project)

if (navigationIssues.length) {
  throw new Error(navigationIssues.map(({ message }) => message).join('\n'))
}

const { files, notices } = await exportProject(project, adapter, {
  extensions,
  loadImage(path) {
    const image = new URL('.' + path, publicFolder)

    if (!image.href.startsWith(publicFolder.href)) {
      throw new Error(`Image must be inside public: ${path}`)
    }

    return readFile(image)
  },
})

if (notices.length) {
  throw new Error(notices.map(({ message }) => message).join('\n'))
}

if (site === 'technical-docs') {
  files['assets/documentation-shell.js'] = await buildDocumentationShell()
  const documentationStyles = await readFile(
    new URL('../docs/site/documentation.css', import.meta.url),
    'utf8',
  )
  files['assets/documentation.css'] = documentationStyles
  const stylesVersion = createHash('sha256').update(documentationStyles).digest('hex').slice(0, 12)

  for (const font of ['source-sans-3.woff2', 'geist-mono.woff2']) {
    files[`assets/fonts/${font}`] = await readFile(
      new URL(`../docs/site/fonts/${font}`, import.meta.url),
    )
  }

  for (const license of ['ui-builder-docs-MIT.txt', 'source-sans-OFL.txt', 'geist-OFL.txt']) {
    files[`licenses/${license}`] = await readFile(
      new URL(`../licenses/${license}`, import.meta.url),
      'utf8',
    )
  }

  const documentationHead = [
    '  <script src="./assets/documentation-shell.js"></script>',
    '  <link rel="preload" href="./assets/fonts/source-sans-3.woff2" as="font" type="font/woff2" crossorigin>',
    `  <link rel="stylesheet" href="./assets/documentation.css?v=${stylesVersion}">`,
    '</head>',
  ].join('\n')

  for (const [path, html] of Object.entries(files)) {
    if (
      path.endsWith('.html') &&
      typeof html === 'string' &&
      html.includes('data-anchor="docs-layout"')
    ) {
      files[path] = renderDocumentationCode(html).replace('</head>', documentationHead)
    }
  }

  await addDocumentationPlaygrounds(files)
  await addDocumentationEditor(files)

  files['builder/technical-docs.json'] = contents
  files['README.md'] = await readFile(new URL('../docs/site/README.md', import.meta.url), 'utf8')
}

const entries = Object.entries(files).map(([path, contents]) => [
  path,
  typeof contents === 'string' ? strToU8(contents) : contents,
])
const archive = zipSync(Object.fromEntries(entries))

await mkdir(outputFolder, { recursive: true })

const temporary = new URL(`${site}.${process.pid}.zip`, outputFolder)
await writeFile(temporary, archive)
await rename(temporary, new URL(`${site}.zip`, outputFolder))

process.stdout.write(`Built .data/publish/${site}.zip\n`)
