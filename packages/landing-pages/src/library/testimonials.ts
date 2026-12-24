import type { BlockProps } from '@ui-builder/core/componentDefinitions'
import type { ContainerProps } from '@ui-builder/core/containerStyle'
import type { BlockTemplate, BlockTemplateNode } from '@ui-builder/core/library'

const examples = [
  {
    name: 'Alex T.',
    quote: 'The moss glaze has so much depth. This is the mug I reach for every morning.',
    product: 'Moss Glaze Mug',
    avatar: 'alex.webp',
  },
  {
    name: 'Jamie R.',
    quote:
      'The woven throw is light enough to use year-round and soft enough to leave on the sofa.',
    product: 'Dune Woven Throw',
    avatar: 'jamie.webp',
  },
  {
    name: 'Morgan L.',
    quote: 'The table lamp gives our reading corner a warm light, and the wood grain is beautiful.',
    product: 'Ember Table Lamp',
    avatar: 'morgan.webp',
  },
]

export function testimonialCardLayer(name: string, props: BlockProps): BlockTemplateNode {
  const author = props.description ?? ''
  return {
    name,
    type: 'container',
    props: { text: '', containerSurface: 'panel', background: '#ffffff', padding: 20, gap: 14 },
    children: [
      {
        name: 'Quote',
        type: 'quote',
        props: { text: props.text, description: '', align: props.align, quoteStyle: 'bare' },
      },
      { name: 'Attribution divider', type: 'divider', props: { text: '' } },
      {
        name: 'Customer attribution',
        type: 'container',
        props: { text: '', padding: 0, gap: 12, layout: 'inline' },
        children: [
          {
            name: 'Customer avatar',
            type: 'avatar',
            props: {
              text: author
                .trim()
                .split(/\s+/)
                .slice(0, 2)
                .map((part) => [...part][0])
                .join('')
                .toLocaleUpperCase(),
              imageSource: props.imageSource,
            },
          },
          {
            name: 'Customer details',
            type: 'container',
            props: { text: '', padding: 0, gap: 2 },
            children: [
              { name: 'Customer name', type: 'text', props: { text: author, size: 'small' } },
              {
                name: 'Product purchased',
                type: 'text',
                props: { text: props.quoteDetail ?? '', size: 'small', textStyle: 'muted' },
              },
            ],
          },
        ],
      },
    ],
  }
}

const quotes = examples.map(({ name, quote, product, avatar }) =>
  testimonialCardLayer(`Sample testimonial from ${name}`, {
    text: quote,
    description: name,
    quoteDetail: product,
    imageSource: `/library/testimonials/${avatar}`,
  }),
)

function testimonialBlock(
  label: string,
  description: string,
  layout: Partial<ContainerProps>,
): BlockTemplate {
  return {
    label,
    description,
    root: {
      name: label,
      type: 'container',
      props: { text: '', landmark: 'section', padding: 24, gap: 18, background: '#f5f7f2' },
      children: [
        {
          name: 'Testimonials heading',
          type: 'heading',
          props: { text: 'What shoppers are saying', headingLevel: 'h2', align: 'center' },
        },
        {
          name: 'Sample testimonial notice',
          type: 'text',
          props: {
            text: 'Example testimonials for this demo.',
            align: 'center',
            size: 'small',
            textStyle: 'muted',
          },
        },
        {
          name: 'Customer quotes',
          type: 'container',
          props: { text: '', padding: 0, gap: 12, ...layout },
          children: quotes,
        },
      ],
    },
  }
}

export const testimonialGrid = testimonialBlock(
  'Testimonial grid',
  'Three editable quotes in a row that stacks on Mobile.',
  { layout: 'row', stackOnMobile: true, matchRowHeights: true },
)

export const testimonialCarousel = testimonialBlock(
  'Testimonial carousel',
  'Three editable quotes with arrows and page dots.',
  { layout: 'carousel', carouselColumns: 2, text: 'Customer testimonials' },
)
