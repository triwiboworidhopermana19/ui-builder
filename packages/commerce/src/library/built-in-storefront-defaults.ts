import type { BlockTemplate } from '@ui-builder/core/library'
import {
  productCardLayer,
  storefrontHeaderLayer,
} from '../storefront/marketplace-template-builders.ts'
import {
  sampleProductImage,
  sampleProductImageAlt,
} from '../components/component-definition-commerce.ts'

export const storefrontHeader: BlockTemplate = {
  label: 'Storefront header',
  description: 'Editable brand, product search, and shopping bag.',
  root: storefrontHeaderLayer('Fieldwork Market', 'Search products and makers'),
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
