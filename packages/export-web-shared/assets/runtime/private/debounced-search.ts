import type { Listen, SearchHandler } from '../types.ts'

interface SearchOptions {
  root: HTMLElement
  listen: Listen
  signal: AbortSignal
  searchDelay: (value: unknown) => number
}

export function createDebouncedSearch({ root, listen, signal, searchDelay }: SearchOptions) {
  const handlers = new Map<string, SearchHandler>()
  const timers = new Map<HTMLInputElement, ReturnType<typeof setTimeout>>()

  function cancelSearch(input: HTMLInputElement) {
    clearTimeout(timers.get(input))
    timers.delete(input)
  }

  function onSearch(kind: string, handler: SearchHandler) {
    handlers.set(kind, handler)
  }

  function attach() {
    if (!handlers.size) {
      return
    }

    listen(root, 'input', ({ target }) => {
      const input = target as HTMLInputElement | null
      const kind = input?.dataset?.search

      if (!kind || typeof input?.value !== 'string') {
        return
      }

      const handler = handlers.get(kind)

      if (!handler) {
        return
      }

      cancelSearch(input)
      const timer = setTimeout(() => {
        timers.delete(input)
        handler(input)
      }, searchDelay(input.dataset.delay))
      timers.set(input, timer)
    })

    signal.addEventListener('abort', () => {
      timers.forEach(clearTimeout)
      timers.clear()
    })
  }

  return { onSearch, cancelSearch, attach }
}
