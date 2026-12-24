import { editorExtensions } from '../builder-extensions'
import {
  copyProjectPage,
  diagnoseProjectNavigation,
  pageSlug,
  parseProjectJson,
  serializeProject,
  type BuilderPage,
  type BuilderProject,
  type ProjectNavigationDiagnostic,
} from '@ui-builder/project-preset'
import { duplicatePageNodes } from './duplicate-page-nodes'
import { useEditorSharedSections } from './useEditorSharedSections'
import type { EditorSession } from '../useEditorSession'

export type ImportedPage = {
  page: BuilderPage
  issues: ProjectNavigationDiagnostic[]
}

export function useEditorPages(session: EditorSession) {
  const { project, layout, mainEdit, selectPage, recordChange } = session
  const sharedSections = useEditorSharedSections(session)

  function savePage(name: string, slug: string, mode: 'add' | 'edit' | 'duplicate', home: boolean) {
    if (mainEdit.value) {
      return 'Finish editing the main component to change pages.'
    }

    name = name.trim().slice(0, 80)
    slug = pageSlug(slug)
    const current = layout.value

    if (!name || !slug) {
      return 'Enter a name and URL slug.'
    }

    const duplicateSlug = project.value.pages.some(
      (page) => page.slug === slug && (mode !== 'edit' || page.id !== current.id),
    )

    if (duplicateSlug) {
      return 'That URL slug is already in use.'
    }

    recordChange()
    if (mode === 'edit') {
      current.name = name
      current.slug = slug

      if (home) {
        project.value.homePageId = current.id
      }

      return
    }

    const id = crypto.randomUUID()

    const nodes =
      mode === 'duplicate' ? duplicatePageNodes(current, id, project.value.sharedSections) : []
    project.value.pages.push({ version: 1, id, name, slug, nodes })

    if (home) {
      project.value.homePageId = id
    }

    selectPage(id)
  }

  function importPage(source: BuilderProject, pageId: string): ImportedPage | string {
    if (mainEdit.value) {
      return 'Finish editing the main component before importing a page.'
    }

    const copied = copyProjectPage(project.value, source, pageId, () => crypto.randomUUID())

    if (!copied) {
      return 'Choose a page to import.'
    }
    if (!parseProjectJson(serializeProject(copied.project), editorExtensions)) {
      return 'The combined project could not be saved. Check its file size and layer count.'
    }

    const issues = diagnoseProjectNavigation(copied.project).filter(
      (issue) => issue.pageId === copied.page.id,
    )
    recordChange()
    project.value = copied.project
    selectPage(copied.page.id)

    return { page: copied.page, issues }
  }

  return { savePage, importPage, ...sharedSections }
}
