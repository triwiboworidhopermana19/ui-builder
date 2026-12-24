import { createApp } from 'vue'
import DocumentationPlayground from './DocumentationPlayground.vue'
import { examples } from './playground-examples'

export function mountPlaygrounds(scope: ParentNode, editorUrl: URL, signal?: AbortSignal) {
  for (const [id, initial] of examples) {
    const section = scope.querySelector(`[data-anchor="${CSS.escape(id)}"]`)

    if (!section) {
      continue
    }

    const root = document.createElement('div')
    section.append(root)

    const app = createApp(DocumentationPlayground, { initial, exampleId: id, editorUrl })
    app.mount(root)

    signal?.addEventListener('abort', () => app.unmount(), { once: true })
  }
}
