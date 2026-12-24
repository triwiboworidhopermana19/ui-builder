import { cpSync, lstatSync, readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const editorManifest = new URL('../package.json', import.meta.url)
const resolve = createRequire(editorManifest).resolve
const publicLibrary = fileURLToPath(new URL('../public/library/', import.meta.url))
const directoryName = /^[a-z0-9]+(?:-[a-z0-9]+)*$/

function readJson(path) {
  return JSON.parse(readFileSync(path, 'utf8'))
}

function libraryManifest(packageName) {
  try {
    return resolve(`${packageName}/library-assets`)
  } catch (error) {
    if (error.code === 'ERR_PACKAGE_PATH_NOT_EXPORTED' || error.code === 'MODULE_NOT_FOUND') return
    throw error
  }
}

function collectDirectories(packageNames) {
  const directories = new Map()
  for (const packageName of packageNames) {
    const manifestPath = libraryManifest(packageName)
    if (!manifestPath) continue

    const manifest = readJson(manifestPath)
    if (
      !Array.isArray(manifest?.directories) ||
      !manifest.directories.every((name) => typeof name === 'string' && directoryName.test(name))
    ) {
      throw new Error(`${packageName} library-assets must list valid directory names.`)
    }

    for (const name of manifest.directories) {
      const previous = directories.get(name)
      if (previous) {
        throw new Error(
          `Library directory "${name}" is declared by ${previous.owner} and ${packageName}.`,
        )
      }

      const source = join(dirname(manifestPath), name)
      if (!lstatSync(source, { throwIfNoEntry: false })?.isDirectory()) {
        throw new Error(`${packageName} is missing its Library directory "${name}".`)
      }
      directories.set(name, { source, owner: packageName })
    }
  }
  return directories
}

function isLibraryAsset(source) {
  const entry = lstatSync(source)
  if (entry.isFile() || entry.isDirectory()) return true
  throw new Error(`Library assets must be regular files or directories: ${source}`)
}

const { dependencies, devDependencies, optionalDependencies } = readJson(editorManifest)
const packageNames = Object.keys({
  ...dependencies,
  ...devDependencies,
  ...optionalDependencies,
}).sort((left, right) => {
  if (left === right) {
    return 0
  }
  return left < right ? -1 : 1
})
const directories = collectDirectories(packageNames)

for (const [name, { source }] of directories) {
  cpSync(source, join(publicLibrary, name), { recursive: true, filter: isLibraryAsset })
}
if (directories.size) console.log(`Published ${directories.size} Library asset directories.`)
