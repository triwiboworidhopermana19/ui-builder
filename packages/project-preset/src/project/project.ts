import {
  createProject as createBasicProject,
  serializeProject as serializeBasicProject,
  snapshotProject as snapshotBasicProject,
  type BuilderProject as BasicProject,
} from '@ui-builder/core/project'
import type { LayoutDocument } from '@ui-builder/core/layout'
import type { BuilderProject } from './project-types.ts'

export {
  pageSlug,
  sharedSectionFor,
  hasLayerConflict,
  maxProjectImportBytes,
} from '@ui-builder/core/project'
export type {
  BuilderPage,
  BuilderProject,
  ProjectNavigationDiagnostic,
  SharedSection,
} from './project-types.ts'
export {
  parseProjectJson,
  readProjectJson,
  parseSharedProductJson,
  readSharedProductEnvelope,
} from './project-restore.ts'
export { diagnoseProjectNavigation } from './project-navigation.ts'
export { copyProjectPage } from './project-page-import.ts'

export function createProject(layout?: LayoutDocument): BuilderProject {
  return { ...createBasicProject(layout), products: [] }
}

export function snapshotProject(project: BuilderProject): BuilderProject {
  const snapshot = snapshotBasicProject(project)
  snapshot.products = project.products.map((product) => ({
    ...product,
    photo: { ...product.photo },
    gallery: product.gallery.map((photo) => ({ ...photo })),
  }))
  return snapshot
}

export function serializeProject(
  project: BasicProject & Partial<Pick<BuilderProject, 'theme' | 'products'>>,
  indent?: number,
) {
  const { theme, products } = project
  return serializeBasicProject(project, indent, { theme, products })
}
