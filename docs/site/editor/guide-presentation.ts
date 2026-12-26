import type { WebsitePresentation } from '../../../src/features/editor/preview/website-presentation'
import { mountDocumentationProse } from '../documentation-prose'
import { mountDocumentation } from '../documentation-shell.js'
import documentationStyles from '../documentation.css?inline'
import { mountPlaygrounds } from '../mount-playgrounds'
import playgroundStyles from '../playground.css?inline'

export const guideWebsitePresentation: WebsitePresentation = {
  selector: '[data-anchor="docs-layout"]',
  styles: [documentationStyles, playgroundStyles].join('\n'),

  matchesCanvas(nodes) {
    return nodes.some(
      (node) => node.type === 'container' && node.props.sectionAnchor === 'docs-layout',
    )
  },

  mount(root, signal) {
    const editorUrl = new URL('./index.html', document.baseURI)

    mountDocumentationProse(root, editorUrl)
    mountDocumentation(root, signal)
    mountPlaygrounds(root, editorUrl, signal)
  },
}
