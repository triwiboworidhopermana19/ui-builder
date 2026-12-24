import { copyNode, findLayoutNode, type LayoutDocument, type LayoutNode } from '../layout/layout.ts'
import { urlSlug as pageSlug } from './url-slug.ts'
import type { BuilderPage, BuilderProject, SharedSection } from './project-types.ts'

export { pageSlug }
export type { BuilderPage, BuilderProject, SharedSection } from './project-types.ts'
export {
  createProjectReader,
  maxProjectImportBytes,
  parseProjectJson,
  readProjectJson,
} from './project-restore.ts'

export function createProject(layout?: LayoutDocument): BuilderProject {
  const initialLayout: LayoutDocument = layout === undefined ? { version: 1, nodes: [] } : layout
  const home = { ...initialLayout, id: 'home', name: 'Home', slug: 'home' }

  return {
    version: 2,
    homePageId: home.id,
    pages: [home],
    sharedSections: [],
    reusableComponents: [],
  }
}

export function snapshotProject<Project extends BuilderProject>(project: Project): Project {
  const copies = new Map<LayoutNode, SharedSection>()
  const sharedSections = project.sharedSections.map((section) => {
    const copy = copyNode(section, (id) => id) as SharedSection
    copies.set(section, copy)
    return copy
  })

  return {
    ...project,
    sharedSections,
    reusableComponents: project.reusableComponents.map((component) => ({
      ...component,
      root: copyNode(component.root, (id) => id),
    })),
    pages: project.pages.map((page) => ({
      ...page,
      nodes: page.nodes.map((node) => copies.get(node) ?? copyNode(node, (id) => id)),
    })),
  }
}

export function serializeProject(project: BuilderProject, indent?: number, data: object = {}) {
  const shared = new Set<LayoutNode>(project.sharedSections)

  return JSON.stringify(
    {
      ...data,
      version: project.version,
      homePageId: project.homePageId,
      reusableComponents: project.reusableComponents,
      sharedSections: project.sharedSections,
      pages: project.pages.map((page) => ({
        ...page,
        nodes: page.nodes.map((node) => (shared.has(node) ? { sharedSectionId: node.id } : node)),
      })),
    },
    null,
    indent,
  )
}

export function sharedSectionFor(
  project: BuilderProject,
  page: BuilderPage,
  id?: string,
): SharedSection | undefined {
  if (!id) {
    return
  }

  return project.sharedSections.find(
    (section) => page.nodes.includes(section) && findLayoutNode([section], id),
  )
}

export function hasLayerConflict(nodes: LayoutNode[], candidate: LayoutNode): boolean {
  return (
    Boolean(findLayoutNode(nodes, candidate.id)) ||
    (candidate.type === 'container' &&
      candidate.children.some((child) => hasLayerConflict(nodes, child)))
  )
}
