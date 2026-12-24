import type { ExtensionRegistry } from '@ui-builder/core'
import { flattenLayoutNodes, layerImageSources } from '@ui-builder/core/layout'
import type { ExportPage, ExportProjectPreparation } from './document.ts'
import { recordImage, type ImageReferences } from './export-images.ts'
import {
  collectDuplicateComponents,
  recordDuplicateLayer,
  type DuplicateLayers,
} from './export-duplicates.ts'
import { reportBrokenLinks } from './navigation-notices.ts'
import type { ExportNotice } from '../notices.ts'

export function collectExportContent(
  pages: readonly ExportPage[],
  { derivePage, componentLabel, notices }: ExportProjectPreparation,
  extensions?: ExtensionRegistry,
) {
  const derivedPages: ExportPage[] = []
  const duplicateLayers: DuplicateLayers = new Map()
  const images: ImageReferences = new Map()
  const navigationNotices: ExportNotice[] = []
  const pageIds = new Set(pages.map(({ id }) => id))

  for (const page of pages) {
    const layers = flattenLayoutNodes(page.nodes)

    if (!notices) {
      reportBrokenLinks(navigationNotices, page, layers, pageIds)
    }

    for (const layer of layers) {
      for (const source of layerImageSources(layer, extensions)) {
        recordImage(images, source, page.title, layer.name || layer.type)
      }

      recordDuplicateLayer(duplicateLayers, page, layer)

      const derived = derivePage?.(page, layer)

      if (!derived) {
        continue
      }

      derivedPages.push(derived.page)

      for (const source of derived.images ?? []) {
        recordImage(images, source, page.title, derived.page.title)
      }
    }
  }

  return {
    images,
    derivedPages,
    notices: notices ?? navigationNotices,
    duplicateComponents: collectDuplicateComponents(duplicateLayers, extensions, componentLabel),
  }
}
