import {
  createProject,
  diagnoseProjectNavigation,
  readProjectJson,
  serializeProject,
  type BuilderPage,
} from '@ui-builder/project-preset'
import { type blockTemplates, type LibraryView } from '@ui-builder/project-preset/library'
import { editorExtensions } from '../builder-extensions'
import { companyPage, landingPage } from './marketing-templates'
import { dashboardPage } from './dashboard-template'
import { createWeddingPage } from './wedding/wedding-template'

type BlockKey = keyof typeof blockTemplates

export const projectTemplates = [
  {
    id: 'commerce',
    label: 'E-commerce',
    description:
      'Pasar Sela’s marketplace with campaigns, categories, product pages, and checkout.',
    thumbnail: 'marketplace',
  },
  {
    id: 'dashboard',
    label: 'Admin dashboard',
    description: 'Store analytics with date filters, order activity, and an inventory watchlist.',
    thumbnail: 'storeDashboard',
  },
  {
    id: 'landing',
    label: 'Landing Page',
    description: 'A launch planning site with a hands-on product tour, workflow, and FAQ.',
    thumbnail: 'hero',
  },
  {
    id: 'company',
    label: 'Company Profile',
    description:
      'A design studio site with expandable case studies, services, and an inquiry form.',
    thumbnail: 'spotlight',
  },
  {
    id: 'wedding',
    label: 'Wedding SPA',
    description:
      'An illustrated Indonesian invitation with animated doors, music, event details, and RSVP.',
    thumbnail: 'testimonialGrid',
  },
] as const satisfies readonly {
  id: string
  label: string
  description: string
  thumbnail: BlockKey
}[]

export type ProjectTemplateId = (typeof projectTemplates)[number]['id']
export type EditorLibraryView = LibraryView | 'templates'

const pageBuilders = {
  dashboard: () => [dashboardPage()],
  landing: () => [landingPage()],
  company: () => [companyPage()],
  wedding: () => [createWeddingPage()],
} satisfies Record<Exclude<ProjectTemplateId, 'commerce'>, () => BuilderPage[]>

export async function createProjectTemplate(id: ProjectTemplateId) {
  const source =
    id === 'commerce'
      ? (await import('../../../../public/examples/pasar-sela.json?raw')).default
      : serializeProject({ ...createProject(), pages: pageBuilders[id]() })
  const project = readProjectJson(source, editorExtensions)?.project

  if (!project || diagnoseProjectNavigation(project).length) {
    throw new Error(`Invalid project template: ${id}`)
  }

  return project
}
