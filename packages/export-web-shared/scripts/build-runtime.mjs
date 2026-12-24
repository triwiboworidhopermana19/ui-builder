import { mkdir, readdir, readFile, writeFile } from 'node:fs/promises'
import { createRequire } from 'node:module'
import { dirname, relative, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { build } from 'vite'

const sourceRoot = fileURLToPath(new URL('../assets/runtime/', import.meta.url))
const outputRoot = new URL('../dist/', import.meta.url)
const generatedRoot = new URL('../src/generated/', import.meta.url)

const require = createRequire(import.meta.url)

const license = await readFile(
  resolve(dirname(require.resolve('valibot')), '../LICENSE.md'),
  'utf8',
)

const licenseComment = `/*!\n${license.trimEnd()}\n*/\n`

async function bundle(file, format, name) {
  const result = await build({
    configFile: false,
    logLevel: 'error',
    build: {
      target: 'es2022',
      lib: { entry: resolve(sourceRoot, file), name, formats: [format] },
      minify: false,
      write: false,
    },
  })

  const [built] = Array.isArray(result) ? result : [result]
  const chunk = built.output.find((item) => item.type === 'chunk' && item.isEntry)

  if (!chunk) {
    throw new Error(`Runtime ${file} has no entry module.`)
  }

  return chunk.code
}

async function compileRuntime() {
  const names = (await readdir(sourceRoot))
    .filter((file) => file.endsWith('.ts'))
    .map((file) => file.slice(0, -3))
    .filter((name) => !['types', 'support', 'skeleton-loading'].includes(name))

  return Object.fromEntries(
    await Promise.all(
      names.map(async (file) => {
        const entry = 'webRuntime'
        const code = await bundle(file + '.ts', 'iife', entry)

        const source = `(() => {\n${licenseComment}${code}\nreturn ${entry}\n})()\n`
        const filename = file === 'reporting' ? 'reporting-runtime' : file

        await writeFile(new URL(filename + '.js', outputRoot), source)

        return [file, source]
      }),
    ),
  )
}

async function readTypeScriptModules() {
  const paths = await readdir(sourceRoot, { recursive: true, withFileTypes: true })

  const modules = paths
    .filter((entry) => entry.isFile() && entry.name.endsWith('.ts'))
    .map((entry) =>
      relative(sourceRoot, resolve(entry.parentPath, entry.name)).replaceAll('\\', '/'),
    )
    .filter((file) => file !== 'support.ts' && !file.startsWith('support/'))
    .sort()

  return Object.fromEntries(
    await Promise.all(
      modules.map(async (file) => [file, await readFile(resolve(sourceRoot, file), 'utf8')]),
    ),
  )
}

await mkdir(outputRoot, { recursive: true })
await mkdir(generatedRoot, { recursive: true })

const [classic, source, skeleton, ...supportBundles] = await Promise.all([
  compileRuntime(),
  readTypeScriptModules(),
  bundle('skeleton-loading.ts', 'es'),
  ...['browser', 'catalog', 'reporting'].map(async (area) => [
    area,
    licenseComment + (await bundle(`support/${area}.ts`, 'es')),
  ]),
])

await writeFile(new URL('skeleton-loading.js', outputRoot), skeleton)

const assets = [
  ['classicRuntimeAssets', classic, 'Readonly<Record<string, string>>'],
  ['typeScriptRuntimeAssets', source, 'Readonly<Record<string, string>>'],
  ['runtimeSupportAssets', Object.fromEntries(supportBundles), 'Readonly<Record<string, string>>'],
]

await writeFile(
  new URL('runtime-assets.ts', generatedRoot),
  assets
    .map(([name, value, type]) => `export const ${name}: ${type} = ${JSON.stringify(value)}\n`)
    .join(''),
)

await writeFile(
  new URL('skeleton-runtime.ts', generatedRoot),
  `export const skeletonLoadingScript: string = ${JSON.stringify(skeleton)}\n`,
)
