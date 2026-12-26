import { createApp } from 'vue'
import DocumentationEditorDialog from './DocumentationEditorDialog.vue'
import DocumentationPlayground from './DocumentationPlayground.vue'
import { editorGuideLinks } from './guide-links'
import { examples } from './playground-examples'

type OpenEditor = (trigger: HTMLElement, focus: string) => void

export function mountPlaygrounds(scope: ParentNode, editorUrl: URL, signal?: AbortSignal) {
  const editors = new Map<string, OpenEditor>()

  for (const [id, initial] of examples) {
    const section = scope.querySelector(`[data-anchor="${CSS.escape(id)}"]`)

    if (!section) {
      continue
    }

    const root = document.createElement('div')
    section.append(root)

    const app = createApp(DocumentationPlayground, {
      initial,
      exampleId: id,
      editorUrl,
    })
    const playground = app.mount(root) as InstanceType<typeof DocumentationPlayground>
    editors.set(id, playground.openEditor)

    signal?.addEventListener('abort', () => app.unmount(), { once: true })
  }

  scope.addEventListener(
    'click',
    (event) => {
      if (
        !(event instanceof MouseEvent) ||
        event.defaultPrevented ||
        event.button !== 0 ||
        event.metaKey ||
        event.ctrlKey ||
        event.shiftKey ||
        event.altKey ||
        !(event.target instanceof Element)
      ) {
        return
      }

      const link = event.target.closest<HTMLAnchorElement>('a.docs-inline-guide')

      if (!link) {
        return
      }

      const destination = new URL(link.href)
      const exampleId = destination.searchParams.get('example')
      const focus = destination.searchParams.get('focus')

      if (
        destination.origin !== editorUrl.origin ||
        destination.pathname !== editorUrl.pathname ||
        !exampleId ||
        !focus ||
        !editorGuideLinks(exampleId).some(({ id }) => id === focus)
      ) {
        return
      }

      event.preventDefault()

      let openEditor = editors.get(exampleId)

      if (!openEditor) {
        const root = document.createElement('div')
        root.style.display = 'contents'
        const container = scope.querySelector('[data-anchor="docs-article"]') ?? link.parentElement
        container?.append(root)

        const app = createApp(DocumentationEditorDialog, {
          exampleId,
          editorUrl,
          hideLaunch: true,
        })
        const dialog = app.mount(root) as InstanceType<typeof DocumentationEditorDialog>
        openEditor = dialog.openEditor
        editors.set(exampleId, openEditor)

        signal?.addEventListener(
          'abort',
          () => {
            app.unmount()
            root.remove()
          },
          { once: true },
        )
      }

      openEditor(link, focus)
    },
    { signal },
  )
}
