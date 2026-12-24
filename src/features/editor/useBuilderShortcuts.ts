import { onMounted, onUnmounted, type Ref } from 'vue'

interface ShortcutActions {
  closePreview: () => void
  applyHistory: (direction: 'undo' | 'redo') => void
}

export function useBuilderShortcuts(preview: Readonly<Ref<boolean>>, actions: ShortcutActions) {
  function handleShortcut(event: KeyboardEvent) {
    if (event.defaultPrevented || event.isComposing || event.altKey) {
      return
    }
    // The canvas and preview have their own Element constructors inside the iframe.
    const target = event.target as HTMLElement | null

    if (preview.value) {
      if (event.key !== 'Escape' || target?.closest?.('dialog[open]')) {
        return
      }

      event.preventDefault()
      actions.closePreview()

      return
    }

    if (!event.metaKey && !event.ctrlKey) {
      return
    }
    if (target?.matches?.('input, textarea, select') || target?.isContentEditable) {
      return
    }

    const key = event.key.toLowerCase()
    if (key === 'z') {
      event.preventDefault()
      actions.applyHistory(event.shiftKey ? 'redo' : 'undo')
    } else if (key === 'y' && event.ctrlKey && !event.shiftKey) {
      event.preventDefault()
      actions.applyHistory('redo')
    }
  }

  onMounted(() => window.addEventListener('keydown', handleShortcut))
  onUnmounted(() => window.removeEventListener('keydown', handleShortcut))

  return handleShortcut
}
