import type { BlockTemplate } from '@ui-builder/core/library'
import type { BlockTemplateNode } from '@ui-builder/core/layout'
import {
  productCardLayer,
  storefrontHeaderLayer,
} from '../storefront/marketplace-template-builders.ts'
import {
  sampleProductImage,
  sampleProductImageAlt,
} from '../components/component-definition-commerce.ts'

function categoryLink(text: string, targetCategory = ''): BlockTemplateNode {
  return { name: text, type: 'catalogCategory', props: { text, targetCategory } }
}

const header = storefrontHeaderLayer('Fieldwork Market', 'Search')
const [brand, search, bag] = header.children

export const storefrontHeader: BlockTemplate = {
  label: 'Storefront header',
  description: 'Two responsive rows for shopping, delivery location, and catalog navigation.',
  root: {
    ...header,
    props: { ...header.props, padding: 16, gap: 12, background: '#ffffff' },
    children: [
      {
        name: 'Store controls',
        type: 'container',
        props: { text: '', layout: 'storeHeaderRow', padding: 0, gap: 10 },
        children: [
          brand,
          search,
          {
            name: 'Account',
            type: 'button',
            props: { text: 'Account', size: 'small', buttonStyle: 'outline', buttonIcon: 'user' },
          },
          bag,
        ],
      },
      {
        name: 'Catalog navigation',
        type: 'container',
        props: { text: '', layout: 'storeHeaderRow', landmark: 'nav', padding: 0, gap: 6 },
        children: [
          {
            name: 'Delivery location',
            type: 'deliveryLocation',
            props: { text: 'Delivery location' },
          },
          {
            name: 'Categories',
            type: 'container',
            props: { text: 'Categories', layout: 'disclosure', padding: 0, gap: 4 },
            children: [
              categoryLink('Ceramics', 'Ceramics'),
              categoryLink('Lighting', 'Lighting'),
              categoryLink('Textiles', 'Textiles'),
            ],
          },
          categoryLink('All products'),
          categoryLink('Shop ceramics', 'Ceramics'),
        ],
      },
    ],
  },
}

export const productCard: BlockTemplate = {
  label: 'Product card',
  description: 'A compact listing with an editable product page and a bag button.',
  root: productCardLayer('Moss Glaze Mug', {
    text: 'Moss Glaze Mug',
    imageSource: sampleProductImage,
    imageAlt: sampleProductImageAlt,
    maker: 'Rook Ceramics',
    price: '$32',
    productCategory: 'Ceramics',
    productLabel: 'Bestseller',
    description: 'Hand-glazed stoneware with a generous handle.',
    sku: 'moss-mug',
  }),
}
