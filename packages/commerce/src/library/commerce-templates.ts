import type { BlockTemplate } from '@ui-builder/core/library'
import { checkoutPage, shoppingBagPage } from '../storefront/checkout-layers.ts'
import { catalogControls, productCardLayer } from '../storefront/marketplace-template-builders.ts'
import {
  sampleProductImage,
  sampleProductImageAlt,
} from '../components/component-definition-commerce.ts'
import { productCard, storefrontHeader } from './built-in-storefront-defaults.ts'
import { makerSlider, marketplaceFeatures, shopFooter } from './built-in-marketplace-templates.ts'

export const commerceTemplates = {
  dailyDeals: {
    label: 'Daily deals header',
    description: 'A section heading with a live, editable sale deadline.',
    root: {
      name: 'Daily deals header',
      type: 'container',
      props: { text: '', layout: 'toolbar', padding: 12, gap: 10, background: '#f1e8fb' },
      children: [
        {
          name: 'Deals heading',
          type: 'heading',
          props: { text: 'Daily deals', headingLevel: 'h2' },
        },
        {
          name: 'Sale countdown',
          type: 'countdown',
          props: { text: 'Ends in', countdownEnd: '16:59Z', description: 'Offer ended' },
        },
      ],
    },
  },
  marketplaceFeatures,
  makerSlider,
  shopFooter,
  storefrontHeader,
  shoppingBagPage,
  checkoutPage,
  productCard,
  marketplace: {
    label: 'Marketplace catalog',
    description: 'Six product cards with search and category filters.',
    root: {
      name: 'Marketplace catalog',
      type: 'container',
      props: { text: '', layout: 'catalog', padding: 16, gap: 16 },
      children: [
        ...catalogControls('', ['Ceramics', 'Lighting', 'Textiles'], false),
        productCardLayer('Moss Glaze Mug', {
          text: 'Moss Glaze Mug',
          sku: 'moss-mug',
          maker: 'Rook Ceramics',
          productCategory: 'Ceramics',
          price: '$32',
          productLabel: 'Bestseller',
          imageSource: sampleProductImage,
          imageAlt: sampleProductImageAlt,
          description: 'Hand-glazed stoneware with a generous handle. Holds 330 ml.',
        }),
        productCardLayer('Dune Woven Throw', {
          text: 'Dune Woven Throw',
          sku: 'dune-throw',
          maker: 'Still Loom',
          productCategory: 'Textiles',
          price: '$86',
          productLabel: '',
          imageSource: '/library/marketplace/dune-throw.webp',
          imageAlt: 'A folded linen throw with sand-colored stripes and fringe',
          description:
            'A soft linen-cotton throw with woven stripes and knotted fringe. 130 × 170 cm.',
        }),
        productCardLayer('Ember Table Lamp', {
          text: 'Ember Table Lamp',
          sku: 'ember-lamp',
          maker: 'Common Grain',
          productCategory: 'Lighting',
          price: '$148',
          productLabel: 'Small batch',
          imageSource: '/library/marketplace/ember-lamp.webp',
          imageAlt: 'A lamp with a rounded wooden base and a cream fabric shade',
          description: 'A turned wood base and an unbleached fabric shade. 42 cm tall.',
        }),
        productCardLayer('Indigo Serving Bowl', {
          text: 'Indigo Serving Bowl',
          sku: 'indigo-bowl',
          maker: 'Rook Ceramics',
          productCategory: 'Ceramics',
          price: '$52',
          productLabel: '',
          imageSource: '/library/marketplace/indigo-bowl.webp',
          imageAlt: 'A shallow stoneware bowl with a mottled blue and white glaze',
          description:
            'A wide stoneware bowl for sharing dishes. Each cobalt glaze comes out a little differently.',
        }),
        productCardLayer('Tide Linen Cushion', {
          text: 'Tide Linen Cushion',
          sku: 'tide-cushion',
          maker: 'Still Loom',
          productCategory: 'Textiles',
          price: '$46',
          productLabel: 'New',
          imageSource: '/library/marketplace/tide-cushion.webp',
          imageAlt: 'A square, blue-gray linen cushion',
          description: 'A 45 cm washed-linen cushion with a concealed zip. Insert included.',
        }),
        productCardLayer('Terra Stem Vase', {
          text: 'Terra Stem Vase',
          sku: 'terra-vase',
          maker: 'Rook Ceramics',
          productCategory: 'Ceramics',
          price: '$58',
          productLabel: '',
          imageSource: '/library/marketplace/terra-vase.webp',
          imageAlt: 'A round terracotta vase holding dried stems',
          description:
            'A hand-thrown terracotta vase for dried stems, with a matte exterior and a narrow neck.',
        }),
      ],
    },
  },
} satisfies Record<string, BlockTemplate>
