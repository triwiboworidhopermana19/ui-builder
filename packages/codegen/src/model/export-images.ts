import { normalizeImageSource } from '@ui-builder/core/componentDefinitions'
import type { ExportFiles, ExportOptions } from './document.ts'
import { addNotice, type ExportNotice } from '../notices.ts'

type ImageReference = Pick<ExportNotice, 'page' | 'layer'>
export type ImageReferences = Map<string, ImageReference[]>

type ImageBundleResult =
  | { source: string; path: string; bytes: Uint8Array }
  | { references: ImageReference[]; message: string }

const charactersOutsidePortableFilename = /[^a-z0-9._-]/gi

export function recordImage(
  images: ImageReferences,
  source: string | undefined,
  page: string,
  layer: string,
) {
  if (!source || !normalizeImageSource(source)) {
    return
  }

  const references = images.get(source) ?? []

  references.push({ page, layer })
  images.set(source, references)
}

async function bundleImage(
  source: string,
  references: ImageReference[],
  index: number,
  loadImage: ExportOptions['loadImage'],
): Promise<ImageBundleResult> {
  if (!source.startsWith('/')) {
    return { references, message: 'This image uses an external URL and needs network access.' }
  }

  const unavailable = { references, message: `Could not bundle ${source}.` }

  try {
    const bytes = await loadImage?.(source)

    if (!bytes) {
      return unavailable
    }

    const pathname = new URL(source, 'https://assets.invalid').pathname
    const filename = pathname.split('/').at(-1)
    const basename = filename?.replace(charactersOutsidePortableFilename, '-') || 'image'

    return { source, path: `assets/${index + 1}-${basename}`, bytes }
  } catch {
    return unavailable
  }
}

export async function bundleExportImages(
  images: ImageReferences,
  loadImage: ExportOptions['loadImage'],
) {
  const paths: Record<string, string> = {}
  const files: ExportFiles = {}
  const notices: ExportNotice[] = []

  const results = await Promise.all(
    [...images].map(([source, references], index) =>
      bundleImage(source, references, index, loadImage),
    ),
  )

  for (const result of results) {
    if ('message' in result) {
      for (const { page, layer } of result.references) {
        addNotice(notices, page, layer, result.message)
      }

      continue
    }

    const { source, path, bytes } = result
    paths[source] = path
    files[path] = bytes
  }

  return { paths, files, notices }
}
