import {
  parseProjectJson,
  serializeProject,
  type BuilderProject,
  type ExtensionRegistry,
} from '@ui-builder/core'
import type { LayoutNode } from '@ui-builder/core/layout'
import { addNotice, type ExportNotice } from '../notices.ts'
import { collectExportContent } from './export-content.ts'
import { bundleExportImages } from './export-images.ts'

export { addNotice, type ExportNotice } from '../notices.ts'

export type ExportFile = string | Uint8Array
export type ExportFiles = Record<string, ExportFile>

export interface ExportPage {
  id: string
  title: string
  slug: string
  file: string
  nodes: LayoutNode[]
  sharedIds: readonly string[]
  extension?: { id: string; data: object }
}

export const exportModelVersion = 1

export interface ExportModel {
  version: typeof exportModelVersion
  pages: ExportPage[]
  home: ExportPage
  components: Readonly<Record<string, { name: string; root: LayoutNode }>>
  assets: Readonly<Record<string, string>>
}

export interface ExportProjectPreparation {
  project: BuilderProject
  notices?: readonly ExportNotice[]
  componentLabel?: (type: LayoutNode['type']) => string | undefined
  resolveNodes?: (nodes: LayoutNode[]) => LayoutNode[]
  derivePage?: (
    page: ExportPage,
    layer: LayoutNode,
  ) => { page: ExportPage; images?: readonly string[] } | undefined
}

export interface ExportOptions {
  loadImage?: (source: string) => Promise<Uint8Array | undefined>
  extensions?: ExtensionRegistry
  prepareProject?: (
    project: BuilderProject,
    extensions?: ExtensionRegistry,
  ) => ExportProjectPreparation | undefined | Promise<ExportProjectPreparation | undefined>
}

function prepareBasicProject(
  project: BuilderProject,
  extensions?: ExtensionRegistry,
): ExportProjectPreparation | undefined {
  const snapshot = parseProjectJson(serializeProject(project), extensions)

  if (!snapshot) {
    return
  }

  return { project: snapshot }
}

export async function prepareExportModel(project: BuilderProject, options: ExportOptions = {}) {
  const prepare = options.prepareProject ?? prepareBasicProject
  const prepared = await prepare(project, options.extensions)

  if (!prepared) {
    throw new Error('Invalid project. Check the pages and layers before exporting.')
  }

  const { project: snapshot, resolveNodes = (nodes) => nodes } = prepared
  const pages = resolveExportPages(snapshot, resolveNodes)
  const home = pages.find(({ id }) => id === snapshot.homePageId)

  if (!home) {
    throw new Error('Choose a home page before exporting.')
  }

  const components = resolveExportComponents(snapshot, resolveNodes)
  const {
    images,
    derivedPages,
    duplicateComponents,
    notices: preparationNotices,
  } = collectExportContent(pages, prepared, options.extensions)

  const { paths, files, notices } = await bundleExportImages(images, options.loadImage)

  for (const { page, layer, message } of preparationNotices) {
    addNotice(notices, page, layer, message)
  }

  const model: ExportModel = {
    version: exportModelVersion,
    pages: [...pages, ...derivedPages],
    home,
    components: Object.fromEntries([...components, ...duplicateComponents]),
    assets: paths,
  }

  return { model, assets: files, notices }
}

function resolveExportPages(
  project: BuilderProject,
  resolveNodes: (nodes: LayoutNode[]) => LayoutNode[],
): ExportPage[] {
  const sharedSections = new Set<LayoutNode>(project.sharedSections)

  return project.pages.map((page) => {
    const file = page.id === project.homePageId ? 'index.html' : `page-${page.slug}.html`
    const nodes = resolveNodes(page.nodes)
    const sharedIds = page.nodes.filter((node) => sharedSections.has(node)).map(({ id }) => id)

    return {
      id: page.id,
      title: page.name,
      slug: page.slug,
      file,
      nodes,
      sharedIds,
    }
  })
}

function resolveExportComponents(
  project: BuilderProject,
  resolveNodes: (nodes: LayoutNode[]) => LayoutNode[],
) {
  const components = new Map<string, ExportModel['components'][string]>()

  for (const { id, name, root } of project.reusableComponents) {
    components.set(id, { name, root: resolveNodes([root])[0] })
  }

  for (const section of project.sharedSections) {
    components.set(`shared:${section.id}`, {
      name: section.name || section.props.text || 'Shared section',
      root: resolveNodes([section])[0],
    })
  }

  return components
}
