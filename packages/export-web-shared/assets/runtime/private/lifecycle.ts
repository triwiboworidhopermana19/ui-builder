export function createLifecycle() {
  const controller = new AbortController()
  const { signal } = controller

  function listen<Name extends keyof WindowEventMap>(
    element: EventTarget,
    event: Name,
    callback: (event: WindowEventMap[Name]) => void,
  ) {
    element.addEventListener(event, callback as EventListener, { signal })
  }

  function repeat(callback: () => void, delay: number) {
    const interval = setInterval(callback, delay)
    signal.addEventListener('abort', () => clearInterval(interval))
  }

  return { signal, listen, repeat, dispose: () => controller.abort() }
}
