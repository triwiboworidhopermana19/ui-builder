{
  const entities = {
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;',
  }

  const text = (value) => String(value ?? '').replace(/[&<>"']/g, (character) => entities[character])

  function attribute(name, value) {
    if (value == null || value === false) {
      return ''
    }

    if (value === true) {
      return ' ' + name
    }

    return ' ' + name + '="' + text(value) + '"'
  }

  const components = {
{{components}}
  }

  for (const placeholder of document.querySelectorAll('template[data-export-component]')) {
    const name = placeholder.dataset.exportComponent

    if (!Object.hasOwn(components, name)) {
      continue
    }

    const props = JSON.parse(placeholder.dataset.exportProps ?? '{}')
    const content = document.createElement('template')
    content.innerHTML = components[name](props)

    placeholder.replaceWith(content.content)
  }
}
