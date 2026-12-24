import { resolveCatalogNodes } from '@ui-builder/commerce/catalogProducts'
import { flattenLayoutNodes, layerImageSources } from '@ui-builder/core/layout'
import {
  diagnoseProjectNavigation,
  type BuilderProject,
  type ProjectNavigationDiagnostic,
} from '@ui-builder/project-preset'
import { layerTitle } from '../layers/layer-labels'
import { editorExtensions } from '../builder-extensions'
import { canLoadLocalImage } from './export-adapters'

type ProjectCheckLocation = {
  pageId: string
  pageName: string
  layerId?: string
  layerName?: string
}

export type ProjectCheck =
  | (ProjectNavigationDiagnostic & { kind: 'navigation' })
  | (ProjectCheckLocation & { kind: 'image' | 'empty'; message: string })

export type RepairPageDestination = (issue: ProjectCheck, pageId: string) => boolean

function collectImageChecks(project: BuilderProject, issues: ProjectCheck[]) {
  const catalog = new Map(project.products.map((product) => [product.id, product]))
  const images = new Map<string, ProjectCheckLocation[]>()

  for (const page of project.pages) {
    const nodes = resolveCatalogNodes(page.nodes, catalog)

    for (const layer of flattenLayoutNodes(nodes)) {
      const sources = layerImageSources(layer, editorExtensions)

      const location = {
        pageId: page.id,
        pageName: page.name,
        layerId: layer.id,
        layerName: layerTitle(layer),
      }
      if (!sources.length && layer.type === 'image' && !layer.props.productGalleryImage) {
        issues.push({ ...location, kind: 'image', message: 'Choose an image for this layer.' })
      }

      for (const source of sources.filter((url) => url.startsWith('/'))) {
        const locations = images.get(source) ?? []
        locations.push(location)
        images.set(source, locations)
      }
    }
  }

  return [...images]
}

export async function checkProject(project: BuilderProject, signal: AbortSignal) {
  const issues: ProjectCheck[] = diagnoseProjectNavigation(project).map((issue) => ({
    ...issue,
    kind: 'navigation',
  }))

  for (const page of project.pages) {
    if (!page.nodes.length) {
      issues.push({
        kind: 'empty',
        pageId: page.id,
        pageName: page.name,
        message: 'This page has no layers.',
      })
    }
  }

  const images = collectImageChecks(project, issues)
  const requestSignal = AbortSignal.any([signal, AbortSignal.timeout(5000)])
  const batchSize = 12

  for (let index = 0; index < images.length && !signal.aborted; index += batchSize) {
    const batch = images.slice(index, index + batchSize)

    const available = await Promise.all(
      batch.map(([source]) => canLoadLocalImage(source, requestSignal)),
    )
    batch.forEach(([source, locations], position) => {
      if (available[position]) {
        return
      }

      for (const location of locations) {
        issues.push({ ...location, kind: 'image', message: `Could not load ${source}.` })
      }
    })
  }

  return issues
}
