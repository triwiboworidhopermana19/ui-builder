import { editorExtensions } from '../builder-extensions'
import { computed, ref } from 'vue'
import {
  diagnoseProjectNavigation,
  maxProjectImportBytes,
  readProjectJson,
  type BuilderProject,
} from '@ui-builder/project-preset'

export function useProjectImport(
  onImport: (project: BuilderProject) => void,
  currentProject: () => BuilderProject,
) {
  const importing = ref(false)
  const importNotice = ref('')
  const showNavigationNotice = ref(false)

  const importMessage = computed(() => {
    const count = showNavigationNotice.value
      ? diagnoseProjectNavigation(currentProject()).length
      : 0

    const notices = importNotice.value ? [importNotice.value] : []
    if (count) {
      const targets = count === 1 ? 'target' : 'targets'
      notices.push(
        `This project has ${count} unresolved navigation ${targets}. Review page, section, filter, bag, and checkout links.`,
      )
    }

    return notices.join(' ')
  })

  async function importCanvas(event: Event) {
    const input = event.currentTarget as HTMLInputElement
    const file = input.files?.[0]
    input.value = ''

    if (!file || importing.value) {
      return
    }

    importNotice.value = ''
    showNavigationNotice.value = false
    if (file.size > maxProjectImportBytes) {
      importNotice.value = 'This project file is too large to import.'

      return
    }

    importing.value = true
    try {
      const imported = readProjectJson(await file.text(), editorExtensions)
      if (!imported) {
        importNotice.value = 'Choose a valid UI Builder canvas JSON file.'

        return
      }

      const { project, discardedBackend } = imported
      onImport(project)

      if (discardedBackend) {
        importNotice.value = 'Imported the visual project and discarded its backend configuration.'
      }

      showNavigationNotice.value = diagnoseProjectNavigation(project).length > 0
    } catch {
      importNotice.value = 'The JSON file could not be read.'
    } finally {
      importing.value = false
    }
  }

  return { importCanvas, importMessage, importing }
}
