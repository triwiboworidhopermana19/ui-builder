import { mkdir, readFile, readdir, writeFile } from 'node:fs/promises'
import { dirname, extname, join, relative } from 'node:path'
import { build } from 'vite'
import { addDocumentationEditor } from '../../scripts/build-docs-editor.mjs'

const assetTypes = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css' }

export function buildDocumentationEditor(files) {
  return addDocumentationEditor(files, {
    coverage: Boolean(process.env.UI_BUILDER_BROWSER_COVERAGE_DIR),
  })
}

export async function writeExportFiles(files, root) {
  await Promise.all(
    Object.entries(files).map(async ([path, contents]) => {
      const destination = join(root, path)
      await mkdir(dirname(destination), { recursive: true })
      await writeFile(destination, contents)
    }),
  )

  return root
}

export async function buildVueExport(files, root) {
  await writeExportFiles(files, root)
  await build({ root, logLevel: 'error' })

  return join(root, 'dist')
}

export async function buildVueAssets(files, root) {
  const output = await buildVueExport(files, root)
  const paths = await readdir(output, { recursive: true, withFileTypes: true })

  const assets = await Promise.all(
    paths
      .filter((path) => path.isFile())
      .map(async (path) => {
        const file = join(path.parentPath, path.name)

        return [relative(output, file), await readFile(file)]
      }),
  )

  return Object.fromEntries(assets)
}

export async function openExport(page, origin, files, entry = 'index.html') {
  const directory = '/__test-export/'

  await page.route(`**${directory}**`, async (route) => {
    const pathname = new URL(route.request().url()).pathname
    const name = pathname.slice(directory.length)
    const contents = files[name]

    if (!contents) {
      await route.fulfill({ status: 404 })

      return
    }

    await route.fulfill({ body: Buffer.from(contents), contentType: assetTypes[extname(name)] })
  })

  await page.goto(new URL(directory + entry, origin).href)
}
