import { normalizeFilePath } from './file-tree.ts'

export type WorkspaceFile = { path: string; text: string; language?: string }

export const maxWorkspaceFiles = 32

const directoryEnding = /[\\/]$/

function readWorkspaceFile(value: unknown): WorkspaceFile | undefined {
  if (!value || typeof value !== 'object' || !('path' in value) || !('text' in value)) {
    return
  }

  const { path, text } = value
  if (typeof path !== 'string' || typeof text !== 'string' || directoryEnding.test(path.trim())) {
    return
  }

  const normalized = normalizeFilePath(path)
  if (!normalized) {
    return
  }

  const language =
    'language' in value && typeof value.language === 'string' ? value.language : undefined

  return { path: normalized, text, language }
}

export function validateWorkspaceFiles(entries: readonly unknown[]) {
  if (entries.length > maxWorkspaceFiles) {
    return { error: `Add up to ${maxWorkspaceFiles} files.` }
  }

  const files = new Map<string, WorkspaceFile>()

  for (const [index, entry] of entries.entries()) {
    const file = readWorkspaceFile(entry)
    if (!file) {
      return { error: `Enter a valid file path for file ${index + 1}, such as src/main.ts.` }
    }
    if (files.has(file.path)) {
      return { error: `A file named ${file.path} already exists.` }
    }

    files.set(file.path, file)
  }

  const paths = [...files.keys()]
  const conflict = paths.find((path) => paths.some((other) => other.startsWith(path + '/')))
  if (conflict) {
    return { error: `${conflict} is used as both a file and a folder.` }
  }

  return { files: [...files.values()] }
}

export function readWorkspaceFiles(source: string) {
  let entries: unknown

  try {
    entries = JSON.parse(source)
  } catch {
    return
  }

  if (Array.isArray(entries)) {
    return validateWorkspaceFiles(entries).files
  }
}
