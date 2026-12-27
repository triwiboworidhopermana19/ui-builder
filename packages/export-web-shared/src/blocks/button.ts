import { addNotice, type ExportPage } from '@ui-builder/codegen'
import type { BlockProps } from '@ui-builder/core/componentDefinitions'
import type { LayoutNode } from '@ui-builder/core/layout'
import { fillContrast } from '@ui-builder/core/layerStyle'
import { safeActionUrl, type ButtonAction } from '@ui-builder/core/pageActions'
import { writePageArrival } from '@ui-builder/core/pageArrival'
import { element as el, styleDeclarations, type MarkupNode } from '../markup.ts'
import type { ExportRenderer } from '../render.ts'
import { bagPage, checkoutPage } from '../storefront/shopping-bag.ts'

interface ButtonMarkup {
  attrs: { class: string }
  content: (MarkupNode | undefined)[]
}

function buttonMarkup(renderer: ExportRenderer, page: ExportPage, props: BlockProps): ButtonMarkup {
  const { text, action, buttonIcon, buttonStyle, imageSource, fullWidth } = props
  const tile = buttonStyle === 'tile'
  const photo = tile && renderer.asset(page, imageSource)
  const icon = photo
    ? el('img', { src: photo, alt: '', loading: 'lazy' })
    : renderer.icon(buttonIcon)

  let label: MarkupNode = text

  if (action?.kind === 'openBag' && text) {
    label = el('span', { class: 'storefront-bag-label' }, text)
  } else if (tile) {
    label = el('span', {}, text)
  }

  const content = [icon, label]
  const variant = buttonStyle === 'text' ? 'commerce-text-link' : (buttonStyle ?? 'primary')

  const attrs = {
    class: ['action', 'storefront-button', variant, tile && 'commerce-tile', fullWidth && 'full']
      .filter(Boolean)
      .join(' '),
  }

  return { attrs, content }
}

export function renderButton(renderer: ExportRenderer, page: ExportPage, node: LayoutNode) {
  const { action } = node.props
  const button = buttonMarkup(renderer, page, node.props)
  const { attrs, content } = button

  if (action?.kind === 'page') {
    return renderPageLink(renderer, page, node, button, action)
  }

  if (action?.kind === 'section' && action.target) {
    return el(
      'a',
      { ...attrs, href: `#${action.target}`, 'data-section-link': action.target },
      ...content,
    )
  }

  if (action?.kind === 'url') {
    const href = safeActionUrl(action.target)

    if (href) {
      return el('a', { ...attrs, href, target: '_blank', rel: 'noopener noreferrer' }, ...content)
    }
  }

  if (action?.kind === 'back') {
    return el('button', { ...attrs, type: 'button', 'data-back': '' }, ...content)
  }

  if (action?.kind === 'openBag') {
    return renderBagButton(renderer, page, node.props, button, action.target)
  }

  if (action?.kind === 'checkout') {
    return renderCheckoutLink(renderer, page, button, action.target)
  }

  return el('button', { ...attrs, type: 'button' }, ...content)
}

function renderPageLink(
  renderer: ExportRenderer,
  page: ExportPage,
  node: LayoutNode,
  { attrs, content }: ButtonMarkup,
  action: Extract<ButtonAction, { kind: 'page' }>,
) {
  const target = renderer.document.pages.find(({ id }) => id === action.target)

  if (!target) {
    addNotice(
      renderer.notices,
      page.title,
      node.name || node.props.text || node.id,
      'This button has no valid destination page.',
    )

    return el('button', { ...attrs, type: 'button', disabled: true }, ...content)
  }

  const query = new URLSearchParams()
  writePageArrival(query, action)
  const search = query.size ? `?${query}` : ''

  const current = target.id === page.id && action.collection === undefined && !action.filter
  const currentGroup = action.activeOn?.includes(page.id)
  let currentLocation: 'page' | 'location' | undefined

  if (current) {
    currentLocation = 'page'
  } else if (currentGroup) {
    currentLocation = 'location'
  }

  return el(
    'a',
    {
      ...attrs,
      href: renderer.link(page, target) + search,
      'data-page-link': node.props.buttonStyle ?? 'primary',
      'aria-current': currentLocation,
      'data-current-page': current || currentGroup ? '' : undefined,
    },
    ...content,
  )
}

function renderBagButton(
  renderer: ExportRenderer,
  page: ExportPage,
  props: BlockProps,
  { attrs, content }: ButtonMarkup,
  pageId?: string,
) {
  const label = props.text.trim() || 'Shopping bag'
  const counter = renderBagCounter(props)
  const bagAttrs = {
    ...attrs,
    'data-storefront-bag': '',
    'data-bag-label': counter ? label : undefined,
    'aria-label': counter ? `${label}, 0 items` : label,
  }

  const target = bagPage(renderer.document.pages, pageId)
  const href = target && renderer.link(page, target)

  return href
    ? el('a', { ...bagAttrs, href }, ...content, counter)
    : el(
        'button',
        {
          ...bagAttrs,
          type: 'button',
          disabled: true,
        },
        ...content,
        counter,
      )
}

function renderCheckoutLink(
  renderer: ExportRenderer,
  page: ExportPage,
  { attrs, content }: ButtonMarkup,
  pageId?: string,
) {
  const target = checkoutPage(renderer.document.pages, pageId)

  return target
    ? el('a', { ...attrs, href: renderer.link(page, target), 'data-cart-checkout': '' }, ...content)
    : el('button', { ...attrs, type: 'button', disabled: true }, ...content)
}

function renderBagCounter({ bagCounter, bagBadgeColor, bagBadgePosition }: BlockProps) {
  if (bagCounter === 'hidden') {
    return
  }

  const badge = bagCounter === 'badge'
  const badgeClass = badge ? 'bag-badge ' + (bagBadgePosition ?? 'top-right') : ''

  const badgeStyle = badge
    ? styleDeclarations({
        '--bag-badge': bagBadgeColor,
        color: fillContrast({ fill: bagBadgeColor })?.color,
      })
    : undefined

  return el(
    'span',
    {
      class: 'bag-count ' + badgeClass,
      style: badgeStyle,
      'data-bag-count': '',
      'aria-hidden': 'true',
    },
    '0',
  )
}
