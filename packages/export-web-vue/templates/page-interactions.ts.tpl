import { useTemplateRef } from 'vue'
{{imports}}

export function usePageInteractions() {
  const root = useTemplateRef<HTMLElement>('root')
  const disposers: ((() => void) | undefined)[] = []

  function dispose() {
    for (const cleanup of disposers.splice(0).reverse()) {
      cleanup?.()
    }
  }

  function mount() {
    const page = root.value

    if (!page) {
      return
    }

    dispose()

    try {
{{mounts}}
    } catch (error) {
      dispose()
      throw error
    }
  }

  return { mount, dispose }
}
