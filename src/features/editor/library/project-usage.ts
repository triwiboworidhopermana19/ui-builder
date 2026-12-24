import type { LayoutNode } from '@ui-builder/core/layout'
import type { BuilderPage, BuilderProject } from '@ui-builder/project-preset'

export type PageUsage = Pick<BuilderPage, 'id' | 'name' | 'slug'> & { copies: number }

export type ProjectUsage = {
  sections: Map<string, PageUsage[]>
  components: Map<string, PageUsage[]>
}

function countCopies(nodes: LayoutNode[], counts: Map<string, number>) {
  for (const node of nodes) {
    const id = node.reusableComponentId

    if (id) {
      counts.set(id, (counts.get(id) ?? 0) + 1)
    } else if (node.type === 'container') {
      countCopies(node.children, counts)
    }
  }
}

function addUsage(
  entries: Map<string, PageUsage[]>,
  id: string,
  page: BuilderPage,
  copies: number,
) {
  const usage = entries.get(id) ?? []
  usage.push({ id: page.id, name: page.name, slug: page.slug, copies })
  entries.set(id, usage)
}

export function collectProjectUsage(project: BuilderProject): ProjectUsage {
  const shared = new Set<LayoutNode>(project.sharedSections)
  const sections = new Map<string, PageUsage[]>()
  const components = new Map<string, PageUsage[]>()

  for (const page of project.pages) {
    for (const node of page.nodes) {
      if (shared.has(node)) {
        addUsage(sections, node.id, page, 1)
      }
    }

    const counts = new Map<string, number>()
    countCopies(page.nodes, counts)

    for (const [id, copies] of counts) {
      addUsage(components, id, page, copies)
    }
  }

  return { sections, components }
}
