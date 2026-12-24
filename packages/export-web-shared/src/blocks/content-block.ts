import { addNotice, type ExportPage } from '@ui-builder/codegen'
import type { LayoutNode } from '@ui-builder/core/layout'
import { renderButton } from './button.ts'
import { renderContactForm } from './contact-form.ts'
import { element as el, type ElementNode } from '../markup.ts'
import type { ExportRenderer, RenderContext } from '../render.ts'
import { renderCatalogBlock } from './content-block-catalog.ts'
import { renderCommerceBlock } from './content-block-commerce.ts'
import { renderMediaBlock } from './content-block-media.ts'
import { renderReportingBlock } from './content-block-reporting.ts'

export function renderBlock(
  renderer: ExportRenderer,
  page: ExportPage,
  node: LayoutNode,
  context: RenderContext,
): ElementNode {
  const { props } = node
  const { text, description } = props
  const subtitle = description ? el('p', { class: 'muted' }, description) : undefined

  const specializedBlock =
    renderMediaBlock(renderer, page, node, context) ??
    renderCatalogBlock(renderer, node) ??
    renderCommerceBlock(renderer, page, node, context) ??
    renderReportingBlock(renderer, node, context)

  if (specializedBlock) {
    return specializedBlock
  }

  switch (node.type) {
    case 'text':
      return el('p', { class: props.textStyle === 'muted' ? 'copy muted' : 'copy' }, text)

    case 'button':
      return renderButton(renderer, page, node)

    case 'contactForm':
      return renderContactForm(props)

    case 'countdown':
      return el(
        'span',
        { class: 'offer-clock', 'data-countdown': props.countdownEnd },
        el('span', {}, text),
        el('span', { class: 'offer-clock-digits', role: 'timer' }, description ?? ''),
      )

    case 'sectionLink': {
      const target = props.sectionTarget || ''

      return el(
        'a',
        {
          href: target ? `#${target}` : undefined,
          'data-section-link': target,
          'data-collection-link': props.targetCategory,
        },
        text,
      )
    }

    case 'card':
    case 'alert':
      return el(
        'article',
        { class: `surface-panel tone-${props.tone ?? 'neutral'}` },
        el('h3', {}, text),
        subtitle,
      )

    case 'badge':
      return el('span', { class: `badge tone-${props.tone ?? 'neutral'}` }, text)

    case 'list':
      return el(
        props.listStyle === 'numbers' ? 'ol' : 'ul',
        {},
        ...text
          .split(/\r?\n/)
          .filter(Boolean)
          .map((row) => el('li', {}, row)),
      )

    case 'divider':
      return el(
        'div',
        { class: `divider ${props.dividerStyle ?? ''}` },
        el('hr'),
        text ? el('span', {}, text) : undefined,
      )

    default:
      addNotice(
        renderer.notices,
        page.title,
        node.name || node.type,
        'This older component was exported as text.',
      )

      return el('div', {}, text, subtitle)
  }
}
