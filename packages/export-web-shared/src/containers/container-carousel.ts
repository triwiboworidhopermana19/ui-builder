import type { LayoutNode } from '@ui-builder/core/layout'
import { element, type Attribute, type ElementNode } from '../markup.ts'
import type { ExportRenderer } from '../render.ts'

type ContainerNode = Extract<LayoutNode, { type: 'container' }>
type ContainerAttributes = Record<string, Attribute | undefined>

export function renderCarousel(
  renderer: ExportRenderer,
  { text, carouselColumns, carouselAutoplay }: ContainerNode['props'],
  attributes: ContainerAttributes,
  slides: ElementNode[],
) {
  const previousSlide = element(
    'button',
    { type: 'button', 'data-carousel-step': '-1', 'aria-label': 'Previous slide' },
    renderer.navigationIcon('chevron'),
  )

  const nextSlide = element(
    'button',
    { type: 'button', 'data-carousel-step': '1', 'aria-label': 'Next slide' },
    renderer.navigationIcon('chevron'),
  )

  const autoplayToggle =
    carouselAutoplay &&
    element(
      'button',
      { type: 'button', class: 'carousel-autoplay', 'data-carousel-toggle': '' },
      'Pause',
    )

  const slideTrack = element(
    'div',
    { class: 'carousel-strip', 'data-carousel-strip': '', tabindex: '0' },
    ...slides,
  )

  const navigation = element(
    'div',
    { class: 'carousel-navigation', 'aria-label': 'Carousel controls', role: 'group' },
    element('div', { class: 'carousel-arrows' }, previousSlide, nextSlide, autoplayToggle),
    element('div', {
      class: 'carousel-pages',
      'data-carousel-pages': '',
      role: 'group',
      'aria-label': 'Carousel pages',
    }),
  )

  return element(
    'section',
    {
      ...attributes,
      'aria-label': text || 'Carousel',
      'data-carousel': '',
      'data-columns': carouselColumns,
      'data-autoplay': carouselAutoplay ? 'true' : 'false',
    },
    slideTrack,
    navigation,
    element('span', {
      class: 'visually-hidden',
      'data-carousel-count': '',
      role: 'status',
      'aria-live': carouselAutoplay ? 'off' : 'polite',
    }),
  )
}
