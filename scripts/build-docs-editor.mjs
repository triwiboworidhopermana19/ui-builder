import { readFile, readdir } from 'node:fs/promises'
import { join, relative, sep } from 'node:path'
import { fileURLToPath } from 'node:url'
import { build } from 'vite'

const editorRoot = new URL('../docs/site/editor/', import.meta.url)
const publicRoot = new URL('../public/', import.meta.url)

export async function addDocumentationEditor(files, { coverage = false } = {}) {
  const bundle = await build({
    configFile: fileURLToPath(new URL('../vite.config.ts', import.meta.url)),
    root: fileURLToPath(editorRoot),
    base: './',
    publicDir: false,
    logLevel: 'error',
    resolve: {
      alias: {
        './host-extensions': fileURLToPath(new URL('host-extensions.ts', editorRoot)),
      },
    },
    build: {
      license: true,
      write: false,
      sourcemap: coverage ? 'inline' : false,
      minify: coverage ? false : undefined,
    },
  })

  for (const { output } of Array.isArray(bundle) ? bundle : [bundle]) {
    for (const file of output) {
      files[`builder/${file.fileName}`] = file.type === 'chunk' ? file.code : file.source
    }
  }

  const library = await readdir(new URL('library/', publicRoot), {
    recursive: true,
    withFileTypes: true,
  })
  const assets = [
    'icons/lucide.svg',
    'licenses/lucide-ISC.txt',
    ...library
      .filter((entry) => entry.isFile())
      .map((entry) =>
        relative(fileURLToPath(publicRoot), join(entry.parentPath, entry.name))
          .split(sep)
          .join('/'),
      ),
  ]

  for (const path of assets) {
    files[`builder/${path}`] = await readFile(new URL(path, publicRoot))
  }
}
