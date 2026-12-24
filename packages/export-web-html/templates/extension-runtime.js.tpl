{
  const mount = ({{mount}})
  const lifecycle = new AbortController()

  window.addEventListener('pagehide', (event) => {
    if (!event.persisted) {
      lifecycle.abort()
    }
  }, { signal: lifecycle.signal })

  for (const root of document.querySelectorAll({{key}})) {
    mount({ root, signal: lifecycle.signal })
  }
}
