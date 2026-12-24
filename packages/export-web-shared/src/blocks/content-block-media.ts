import type { ExportPage } from '@ui-builder/codegen'
import type { LayoutNode } from '@ui-builder/core/layout'
import { element as el, styleDeclarations, type ElementNode } from '../markup.ts'
import type { ExportRenderer, RenderContext } from '../render.ts'

const ratio = { square: '1/1', wide: '16/9', landscape: '5/4', portrait: '3/4', gallery: '8/9' }

function renderHeading(node: LayoutNode, context: RenderContext): ElementNode {
  const { headingLevel, mobileHeadingSize, text } = node.props
  const { productLink } = context

  const title =
    productLink?.href && node.id === productLink.titleLayerId
      ? el('a', { class: 'export-product-link', href: productLink.href }, text)
      : text

  return el(
    headingLevel ?? 'h3',
    { class: 'heading', 'data-mobile-size': mobileHeadingSize },
    title,
  )
}

function renderImage(
  renderer: ExportRenderer,
  page: ExportPage,
  node: LayoutNode,
  context: RenderContext,
): ElementNode {
  const { description, imageFit, imageRatio, imageSource, opensProductDetails, text } = node.props

  const img = el('img', {
    src: renderer.asset(page, imageSource),
    alt: text,
    loading: 'lazy',
    style: styleDeclarations({
      aspectRatio:
        imageRatio && imageRatio in ratio ? ratio[imageRatio as keyof typeof ratio] : undefined,
      objectFit: imageFit,
    }),
  })

  const href = context.productLink?.href

  const image =
    opensProductDetails && href
      ? el(
          'a',
          { class: 'image-button', href, 'aria-label': `View ${context.product?.title ?? text}` },
          img,
        )
      : img

  return el(
    'figure',
    { class: node.props.transparentImage ? 'image transparent' : 'image' },
    image,
    description ? el('figcaption', { class: 'muted' }, description) : undefined,
  )
}

function renderAvatar(renderer: ExportRenderer, page: ExportPage, node: LayoutNode): ElementNode {
  const { imageSource, text } = node.props
  const source = renderer.asset(page, imageSource)

  return el(
    'span',
    { class: 'avatar' },
    source ? el('img', { src: source, alt: '', loading: 'lazy' }) : text,
  )
}

function renderAccordion(node: LayoutNode): ElementNode {
  const { initiallyOpen, description, text } = node.props

  return el(
    'details',
    { class: 'accordion', open: initiallyOpen || undefined },
    el('summary', {}, text || 'Details'),
    description ? el('p', { class: 'copy muted' }, description) : undefined,
  )
}

function renderQuote(renderer: ExportRenderer, page: ExportPage, node: LayoutNode): ElementNode {
  const { text, description, imageSource, quoteDetail, quoteStyle } = node.props
  const testimonial = quoteStyle === 'testimonial'
  const avatar = renderer.asset(page, imageSource)

  const initials = description
    ?.trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((word) => [...word][0] ?? '')
    .join('')
    .toLocaleUpperCase()

  return el(
    'figure',
    { class: `quote quote-${quoteStyle ?? 'standard'}` },
    (testimonial || quoteStyle === 'bare') &&
      el('span', { class: 'quote-mark', 'aria-hidden': 'true' }, '“'),
    el('blockquote', { class: 'copy' }, text),
    (description || quoteDetail || (testimonial && avatar)) &&
      el(
        'figcaption',
        { class: 'quote-attribution' },
        testimonial &&
          (avatar || initials) &&
          el(
            'span',
            { class: 'quote-avatar', 'aria-hidden': 'true' },
            avatar ? el('img', { src: avatar, alt: '', loading: 'lazy' }) : initials,
          ),
        el(
          'span',
          {},
          description ? el('strong', {}, description) : undefined,
          quoteDetail ? el('small', { class: 'muted' }, quoteDetail) : undefined,
        ),
      ),
  )
}

export function renderMediaBlock(
  renderer: ExportRenderer,
  page: ExportPage,
  node: LayoutNode,
  context: RenderContext,
): ElementNode | undefined {
  switch (node.type) {
    case 'heading':
      return renderHeading(node, context)

    case 'image':
      return renderImage(renderer, page, node, context)

    case 'avatar':
      return renderAvatar(renderer, page, node)

    case 'accordion':
      return renderAccordion(node)

    case 'quote':
      return renderQuote(renderer, page, node)

    default:
      return undefined
  }
}
