import type { BlockTemplate, BlockTemplateNode } from '@ui-builder/core/library'

const collections = [
  {
    category: 'Ceramics',
    description: 'Hand-thrown bowls, mugs, and vases.',
    photo: 'indigo-bowl.webp',
    alt: 'A shallow stoneware bowl with a cobalt and ivory glaze',
    background: '#f4ded1',
  },
  {
    category: 'Textiles',
    description: 'Soft layers in linen and cotton.',
    photo: 'dune-throw.webp',
    alt: 'A folded woven throw with cream and sand-colored stripes',
    background: '#deebf2',
  },
] as const

const collectionTiles: BlockTemplateNode[] = collections.map(
  ({ category, description, photo, alt, background }) => ({
    name: `${category} collection tile`,
    type: 'container',
    props: { text: '', layout: 'row', padding: 12, gap: 8, background },
    style: { wide: { height: 156 } },
    children: [
      {
        name: `${category} collection copy`,
        type: 'container',
        props: { text: '', padding: 4, gap: 5 },
        children: [
          {
            name: `${category} title`,
            type: 'heading',
            props: { text: category, headingLevel: 'h2', size: 'small', mobileHeadingSize: '20px' },
          },
          {
            name: `${category} description`,
            type: 'text',
            props: { text: description, size: 'small' },
          },
          {
            name: `Browse ${category}`,
            type: 'sectionLink',
            props: {
              text: `Shop ${category.toLowerCase()}`,
              sectionTarget: 'shop',
              targetCategory: category,
              buttonStyle: 'secondary',
            },
          },
        ],
      },
      {
        name: `${category} image`,
        type: 'image',
        props: {
          text: alt,
          imageSource: `/library/marketplace/${photo}`,
          imageRatio: 'square',
        },
        style: { base: { width: { value: 132, unit: 'px' }, alignment: 'end' } },
      },
    ],
  }),
)

const campaigns = [
  {
    label: 'The studio edit',
    heading: 'Everyday objects, made with care',
    description: 'Shop home goods in clay, linen, and wood from independent studios.',
    action: 'Shop the collection',
    category: '',
    photo: 'studio-edit.webp',
    alt: 'A terracotta vase, striped linen, and a blue stoneware bowl',
    colors: ['#e7f2df', '#c9dfbd'],
  },
  {
    label: 'Rook Ceramics',
    heading: 'Made to gather around',
    description: 'Hand-thrown stoneware for quiet mornings and meals shared with friends.',
    action: 'Shop ceramics',
    category: 'Ceramics',
    photo: 'cutouts/indigo-bowl.webp',
    alt: 'A blue and ivory stoneware serving bowl',
    colors: ['#f7ece0', '#eed6c5'],
  },
  {
    label: 'Still Loom',
    heading: 'Soft layers for slower days',
    description: 'Natural textures and easy colors for the places you settle in.',
    action: 'Shop textiles',
    category: 'Textiles',
    photo: 'cutouts/dune-throw.webp',
    alt: 'A folded cream and tan linen throw',
    colors: ['#e8f0f4', '#cddfe8'],
  },
] as const

const slides: BlockTemplateNode[] = campaigns.map(
  ({ label, heading, description, action, category, photo, alt, colors }) => ({
    name: `${label} campaign slide`,
    type: 'container',
    props: { text: '', layout: 'row', stackOnMobile: true, padding: 14, gap: 10 },
    style: {
      base: {
        gradient: {
          angle: 126,
          stops: [
            { color: colors[0], position: 0 },
            { color: colors[1], position: 100 },
          ],
        },
      },
      wide: { height: 324 },
    },
    children: [
      {
        name: 'Campaign copy',
        type: 'container',
        props: { text: '', padding: 14, gap: 12 },
        children: [
          { name: 'Campaign label', type: 'badge', props: { text: label, tone: 'neutral' } },
          {
            name: 'Campaign headline',
            type: 'heading',
            props: { text: heading, headingLevel: 'h2', size: 'large', mobileHeadingSize: '30px' },
          },
          { name: 'Campaign description', type: 'text', props: { text: description } },
          {
            name: 'Campaign CTA',
            type: 'sectionLink',
            props: { text: action, sectionTarget: 'shop', targetCategory: category },
          },
        ],
      },
      {
        name: 'Campaign image',
        type: 'image',
        props: {
          text: alt,
          imageSource: `/library/marketplace/${photo}`,
          imageRatio: 'square',
          imageFit: 'contain',
          transparentImage: true,
        },
        style: {
          base: { width: { value: 212, unit: 'px' }, alignment: 'center' },
          wide: { width: { value: 286, unit: 'px' }, alignment: 'center' },
        },
      },
    ],
  }),
)

export const marketplaceFeatures: BlockTemplate = {
  label: 'Marketplace feature row',
  description: 'A campaign carousel alongside two shoppable collection tiles.',
  root: {
    name: 'Marketplace feature row',
    type: 'container',
    props: { text: '', layout: 'split', landmark: 'section', padding: 0, gap: 12 },
    children: [
      {
        name: 'Featured collections carousel',
        type: 'container',
        props: { text: 'Featured collections', layout: 'carousel', padding: 0, gap: 10 },
        children: slides,
      },
      {
        name: 'Featured shopping categories',
        type: 'container',
        props: { text: '', padding: 0, gap: 12 },
        children: collectionTiles,
      },
    ],
  },
}

const makers = [
  {
    name: 'Rook Ceramics',
    story: 'Hand-thrown stoneware with glazes inspired by moss, tide pools, and iron-rich clay.',
    category: 'Ceramics',
    photo: 'moss-mug.webp',
    alt: 'Moss-green ceramic mug made by Rook Ceramics',
  },
  {
    name: 'Still Loom',
    story: 'Woven linens with quiet colors, generous seams, and textures made for daily use.',
    category: 'Textiles',
    photo: 'tide-cushion.webp',
    alt: 'Blue-gray linen cushion made by Still Loom',
  },
  {
    name: 'Common Grain',
    story: 'Small-batch lighting in turned wood and undyed fabrics.',
    category: 'Lighting',
    photo: 'ember-lamp.webp',
    alt: 'Wooden lamp with a linen shade made by Common Grain',
  },
] as const

export const makerSlider: BlockTemplate = {
  label: 'Maker spotlight slider',
  description: 'Three maker stories with photos and collection links.',
  root: {
    name: 'Meet the makers',
    type: 'container',
    props: { text: '', sectionAnchor: 'makers', landmark: 'section', padding: 20, gap: 12 },
    children: [
      {
        name: 'Maker spotlight heading',
        type: 'heading',
        props: {
          text: 'Meet the makers',
          headingLevel: 'h2',
          size: 'large',
          mobileHeadingSize: '24px',
          align: 'center',
        },
      },
      {
        name: 'Maker spotlight introduction',
        type: 'text',
        props: {
          text: 'Three studios behind the objects in our collection.',
          align: 'center',
          textStyle: 'muted',
        },
      },
      {
        name: 'Maker stories slider',
        type: 'container',
        props: {
          text: 'Maker stories',
          layout: 'carousel',
          carouselColumns: 2,
          padding: 0,
          gap: 14,
        },
        children: makers.map(({ name, story, category, photo, alt }) => ({
          name: `${name} slide`,
          type: 'container',
          props: { text: '', padding: 14, gap: 12, background: '#f1f5ef' },
          children: [
            {
              name: 'Maker story and photo',
              type: 'container',
              props: { text: '', layout: 'row', padding: 0, gap: 12 },
              children: [
                {
                  name: 'Maker story',
                  type: 'container',
                  props: { text: '', padding: 2, gap: 6 },
                  children: [
                    {
                      name: 'Maker name',
                      type: 'heading',
                      props: { text: name, headingLevel: 'h3', size: 'small' },
                    },
                    {
                      name: 'Maker story text',
                      type: 'text',
                      props: { text: story, size: 'small' },
                    },
                  ],
                },
                {
                  name: 'Maker product photo',
                  type: 'image',
                  props: {
                    text: alt,
                    imageSource: `/library/marketplace/cutouts/${photo}`,
                    imageRatio: 'square',
                    imageFit: 'contain',
                  },
                  style: { base: { width: { value: 160, unit: 'px' }, alignment: 'end' } },
                },
              ],
            },
            {
              name: 'Shop maker collection',
              type: 'sectionLink',
              props: {
                text: `Shop ${category.toLowerCase()}`,
                sectionTarget: 'shop',
                targetCategory: category,
                buttonStyle: 'secondary',
              },
            },
          ],
        })),
      },
    ],
  },
}

function footerLink(text: string, sectionTarget: string, targetCategory = ''): BlockTemplateNode {
  return {
    name: text,
    type: 'sectionLink',
    props: { text, sectionTarget, targetCategory, buttonStyle: 'secondary' },
  }
}

function footerColumn(heading: string, links: BlockTemplateNode[]): BlockTemplateNode {
  return {
    name: `${heading} links`,
    type: 'container',
    props: { text: '', padding: 0, gap: 1 },
    children: [
      {
        name: heading,
        type: 'heading',
        props: { text: heading, headingLevel: 'h2', size: 'small' },
      },
      ...links,
    ],
  }
}

export const shopFooter: BlockTemplate = {
  label: 'Storefront footer',
  description: 'A dark footer with grouped collection and support links.',
  root: {
    name: 'Storefront footer',
    type: 'container',
    props: { text: '', landmark: 'footer', darkFooter: true, padding: 26, gap: 12 },
    children: [
      {
        name: 'Footer main columns',
        type: 'container',
        props: { text: '', layout: 'split', padding: 0, gap: 26 },
        children: [
          {
            name: 'Footer brand',
            type: 'container',
            props: { text: '', padding: 0, gap: 8 },
            children: [
              {
                name: 'Store name',
                type: 'heading',
                props: { text: 'Fieldwork Market', headingLevel: 'h2', size: 'medium' },
              },
              {
                name: 'Store description',
                type: 'text',
                props: {
                  text: 'Home goods in clay, linen, and wood from independent studios.',
                  textStyle: 'muted',
                },
              },
            ],
          },
          {
            name: 'Footer link groups',
            type: 'container',
            props: { text: '', layout: 'row', padding: 0, gap: 16 },
            children: [
              footerColumn('Shop', [
                footerLink('Ceramics', 'shop', 'Ceramics'),
                footerLink('Textiles', 'shop', 'Textiles'),
                footerLink('Lighting', 'shop', 'Lighting'),
              ]),
              footerColumn('Information', [
                footerLink('Meet the makers', 'makers'),
                footerLink('Delivery & orders', 'help'),
              ]),
            ],
          },
        ],
      },
      { name: 'Footer divider', type: 'divider', props: { text: '' } },
      { ...footerLink('Back to top ↑', 'top'), style: { base: { alignment: 'end' } } },
    ],
  },
}
