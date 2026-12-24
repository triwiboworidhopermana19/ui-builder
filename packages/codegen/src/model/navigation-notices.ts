import type { LayoutNode } from '@ui-builder/core/layout'
import { addNotice, type ExportNotice } from '../notices.ts'
import type { ExportPage } from './document.ts'

function collectSectionAnchors(layers: readonly LayoutNode[]) {
  const anchors = new Set<string>()

  for (const layer of layers) {
    if (layer.type === 'container' && layer.props.sectionAnchor) {
      anchors.add(layer.props.sectionAnchor)
    }
  }

  return anchors
}

export function reportBrokenLinks(
  notices: ExportNotice[],
  page: ExportPage,
  layers: readonly LayoutNode[],
  pageIds: ReadonlySet<string>,
) {
  const anchors = collectSectionAnchors(layers)

  for (const layer of layers) {
    const { action, sectionTarget, text } = layer.props
    const name = layer.name || text || layer.id

    if (action?.kind === 'page' && action.target) {
      if (!pageIds.has(action.target)) {
        addNotice(notices, page.title, name, 'This button has no valid destination page.')
      }

      if (action.filter?.target) {
        addNotice(
          notices,
          page.title,
          name,
          'Arrival filter does not match a filter on its destination page.',
        )
      }
    }

    const anchor = action?.kind === 'section' ? action.target : sectionTarget
    if (anchor && !anchors.has(anchor)) {
      addNotice(notices, page.title, name, 'Links to a section anchor that does not exist.')
    }
  }
}
