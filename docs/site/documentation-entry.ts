import { mountDocumentationProse } from './documentation-prose'
import { mountDocumentation } from './documentation-shell.js'

document.addEventListener(
  'DOMContentLoaded',
  () => {
    mountDocumentationProse(document, new URL('./builder/index.html', document.baseURI))
    mountDocumentation(document)
  },
  { once: true },
)
