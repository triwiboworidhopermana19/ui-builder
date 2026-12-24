// eslint-disable-next-line no-control-regex -- Archive filenames reject control characters.
const forbiddenArchivePathCharacters = /[\\:\u0000-\u001f\u007f<>?"*|]/
const trailingDotOrSpace = /[. ]$/
const windowsDeviceName = /^(?:con|prn|aux|nul|com[1-9]|lpt[1-9])(?:\..*)?$/i

function isUnsafeArchivePath(path: string) {
  if (!path || forbiddenArchivePathCharacters.test(path)) {
    return true
  }

  return path
    .split('/')
    .some(
      (segment) =>
        !segment ||
        segment === '.' ||
        segment === '..' ||
        trailingDotOrSpace.test(segment) ||
        windowsDeviceName.test(segment),
    )
}

export function validateArchivePaths(paths: string[]) {
  const files = new Set<string>()
  const directories = new Set<string>()

  for (const path of paths) {
    if (isUnsafeArchivePath(path)) {
      throw new Error(`Unsafe export path: ${path}`)
    }

    const normalized = path.normalize('NFC').toLowerCase()
    if (files.has(normalized) || directories.has(normalized)) {
      throw new Error(`Conflicting export path: ${path}`)
    }

    let parentPath = ''
    const parentSegments = normalized.split('/').slice(0, -1)

    for (const segment of parentSegments) {
      if (parentPath) {
        parentPath += '/'
      }
      parentPath += segment

      if (files.has(parentPath)) {
        throw new Error(`Conflicting export path: ${path}`)
      }

      directories.add(parentPath)
    }

    files.add(normalized)
  }
}

export function relativeFile(fromFile: string, toFile: string) {
  const fromDirectory = fromFile.split('/').slice(0, -1)
  const destination = toFile.split('/')

  let sharedSegments = 0

  while (
    sharedSegments < fromDirectory.length &&
    fromDirectory[sharedSegments] === destination[sharedSegments]
  ) {
    sharedSegments++
  }

  const parentDirectories = fromDirectory.length - sharedSegments
  const destinationPath = destination.slice(sharedSegments).join('/')

  return '../'.repeat(parentDirectories) + destinationPath
}
