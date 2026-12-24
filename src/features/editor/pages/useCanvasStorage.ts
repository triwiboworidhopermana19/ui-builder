import { editorExtensions } from '../builder-extensions'
import { onMounted, ref, watch, type Ref } from 'vue'
import { readProjectJson, serializeProject, type BuilderProject } from '@ui-builder/project-preset'

export function useCanvasStorage(
  layout: Ref<BuilderProject>,
  selectHome: (id: string) => void,
  scope?: string,
) {
  const storageKey = scope ? `ui-builder:canvas:${scope}` : 'ui-builder:canvas'
  const storageMessage = ref('')

  onMounted(() => {
    try {
      const saved = window.localStorage.getItem(storageKey)
      if (saved !== null) {
        const restored = readProjectJson(saved, editorExtensions)
        if (restored) {
          layout.value = restored.project
          selectHome(restored.project.homePageId)
          if (restored.discardedBackend) {
            storageMessage.value =
              'Loaded the visual project and discarded its backend configuration.'
          }
        } else {
          storageMessage.value = 'The saved canvas could not be loaded.'
        }
      }
    } catch {
      storageMessage.value = 'The saved canvas could not be loaded.'
    }

    // Start saving after loading so an empty startup canvas cannot replace saved data.
    watch(
      layout,
      (document) => {
        try {
          window.localStorage.setItem(storageKey, serializeProject(document))
          storageMessage.value = ''
        } catch {
          storageMessage.value = 'Canvas changes could not be saved in this browser.'
        }
      },
      { deep: true },
    )
  })

  return storageMessage
}
