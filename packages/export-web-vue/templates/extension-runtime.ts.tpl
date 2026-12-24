{{imports}}

export type RuntimeContext = { root: HTMLElement; signal: AbortSignal }

const components: ReadonlyMap<string, (context: RuntimeContext) => void> = new Map([
{{entries}}
])

export function mountExtensions(page: HTMLElement) {
  const lifecycle = new AbortController()

  try {
    for (const root of page.querySelectorAll<HTMLElement>('[data-builder-extension]')) {
      const mount = components.get(root.dataset.builderExtension ?? '')
      mount?.({ root, signal: lifecycle.signal })
    }
  } catch (error) {
    lifecycle.abort()
    throw error
  }

  return () => lifecycle.abort()
}
