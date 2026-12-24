import type { LayoutNode } from '@ui-builder/core/layout'
import { element as el, type ElementNode } from '../markup.ts'
import type { ExportRenderer } from '../render.ts'

export function renderCatalogBlock(
  renderer: ExportRenderer,
  node: LayoutNode,
): ElementNode | undefined {
  const { props } = node
  const { text, description } = props

  switch (node.type) {
    case 'storeIcon':
      return el('span', { class: 'store-icon' }, renderer.icon(text))

    case 'catalogCategory':
      return el(
        'button',
        {
          class: 'catalog-chip',
          type: 'button',
          'data-category-filter': props.targetCategory?.trim() ?? '',
          'aria-pressed': 'false',
        },
        text,
      )

    case 'catalogResults':
      return el(
        'div',
        { class: 'catalog-results' },
        el('p', { class: 'muted', 'data-catalog-count': '', role: 'status' }),
        el(
          'button',
          {
            class: 'catalog-toggle',
            type: 'button',
            'data-show-all': text,
            'data-show-less': description ?? 'Show fewer',
            hidden: true,
          },
          text,
        ),
        el(
          'button',
          {
            class: 'catalog-toggle catalog-clear',
            type: 'button',
            'data-catalog-clear': '',
            hidden: true,
          },
          'Clear filters',
        ),
      )

    case 'storeSearch':
      return el(
        'div',
        { class: 'store-search', role: 'search' },
        el('input', {
          type: 'search',
          'aria-label': 'Search marketplace',
          placeholder: text,
          'data-search': 'catalog',
          'data-target': props.searchTarget,
          'data-delay': props.searchDelay,
        }),
        el(
          'button',
          { type: 'button', 'aria-label': 'Search', 'data-search-submit': '' },
          renderer.icon('search'),
        ),
      )

    case 'tableSearch':
      return el(
        'label',
        { class: 'search' },
        el('span', { class: 'visually-hidden' }, text),
        el('input', {
          type: 'search',
          placeholder: text,
          'data-search': 'table',
          'data-target': props.searchTarget,
          'data-delay': props.searchDelay,
        }),
      )

    default:
      return undefined
  }
}
