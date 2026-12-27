export type {} from './fields.ts'

import * as v from 'valibot'
import { numberBetween } from '@ui-builder/core/validation'
import type {
  generalComponentDefinitions,
  starterComponentDefinitions,
} from '@ui-builder/core/componentDefinitions'
import { defaultStoreIcon } from './store-icons.ts'
import { description, text, toggle } from '@ui-builder/core/componentFields'
import type { ComponentDefinition } from '@ui-builder/core/componentDefinitions'

import { commerceSelect as select } from './fields.ts'

export const defaultBagBadgeColor = '#1d2924'

export const sampleProductImage = '/library/marketplace/moss-mug.webp'
export const sampleProductImageAlt = 'A moss-green ceramic mug with a rounded handle'

function productField(
  key: 'imageAlt' | 'maker' | 'price' | 'productCategory' | 'productLabel' | 'sku',
  label: string,
  defaultValue = '',
) {
  return { key, label, section: 'Content', control: 'text', defaultValue } as const
}

export const commerceComponentDefinitions = {
  storefront: {
    label: 'Storefront header',
    category: 'Commerce',
    fields: [
      text('Fieldwork Market', 'Marketplace name'),
      description('Search products and makers', 'Search placeholder'),
    ],
  },
  storeIcon: {
    label: 'Store icon',
    category: 'Commerce',
    fields: [
      {
        key: 'text',
        label: 'Icon',
        section: 'Content',
        control: 'icon',
        defaultValue: defaultStoreIcon,
      },
    ],
  },
  storeSearch: {
    label: 'Product search',
    category: 'Commerce',
    fields: [text('Search products', 'Placeholder')],
  },
  deliveryLocation: {
    label: 'Delivery location',
    category: 'Commerce',
    fields: [text('Delivery location', 'Label')],
  },
  cartItems: {
    label: 'Cart items',
    category: 'Commerce',
    fields: [text('Your bag is empty.', 'Empty bag message')],
  },
  orderTotals: {
    label: 'Order totals',
    category: 'Commerce',
    fields: [text('Order summary', 'Heading')],
  },
  checkoutForm: {
    label: 'Checkout form',
    category: 'Commerce',
    fields: [
      text('Place order', 'Submit button label'),
      description('Payment method', 'Payment label'),
    ],
  },
  catalogCategory: {
    label: 'Category filter',
    category: 'Commerce',
    fields: [
      text('All products', 'Button label'),
      {
        key: 'targetCategory',
        label: 'Category to match (blank for all)',
        section: 'Content',
        control: 'text',
        defaultValue: '',
      },
    ],
  },
  catalogResults: {
    label: 'Catalog results',
    category: 'Commerce',
    fields: [text('View all', 'Expand label'), description('Show fewer', 'Collapse label')],
  },
  countdown: {
    label: 'Countdown',
    category: 'Commerce',
    fields: [
      text('Ends in', 'Label'),
      {
        key: 'countdownEnd',
        label: 'Deadline (YYYY-MM-DDTHH:mmZ or daily HH:mmZ)',
        section: 'Content',
        control: 'text',
        defaultValue: '16:59Z',
      },
      description('Offer ended', 'Expired message'),
    ],
  },
  productCategory: {
    label: 'Product category',
    category: 'Commerce',
    fields: [text('Ceramics', 'Category')],
  },
  productPrice: {
    label: 'Product price',
    category: 'Commerce',
    fields: [text('$32', 'Display price (fallback for unlinked inventory)')],
  },
  productReview: {
    label: 'Product review',
    category: 'Commerce',
    fields: [
      text('Add a sample review.', 'Review', 'textarea'),
      {
        key: 'description',
        label: 'Reviewer name',
        section: 'Content',
        control: 'text',
        defaultValue: 'Sample reviewer',
      },
      select('reviewRating', 'Rating', '5', 'Content'),
      { key: 'reviewTopic', label: 'Topic', section: 'Content', control: 'text', defaultValue: '' },
      {
        key: 'reviewDate',
        label: 'Date (YYYY-MM-DD)',
        section: 'Content',
        control: 'text',
        defaultValue: '',
      },
      {
        key: 'imageSource',
        label: 'Review photo URL',
        section: 'Content',
        control: 'image-source',
        defaultValue: '',
      },
      toggle('exampleReview', 'Show example label', 'Behavior'),
    ],
  },
  productBuy: {
    label: 'Add to bag',
    category: 'Commerce',
    fields: [text('Add to bag', 'Button label'), productField('sku', 'Store SKU')],
  },
  product: {
    label: 'Product card',
    category: 'Commerce',
    fields: [
      text('Moss Glaze Mug', 'Product name'),
      productField('maker', 'Maker', 'Rook Ceramics'),
      productField('price', 'Display price', '$32'),
      productField('productCategory', 'Category', 'Ceramics'),
      productField('productLabel', 'Badge', 'Bestseller'),
      productField('sku', 'Store SKU'),
      {
        key: 'imageSource',
        label: 'Image URL',
        section: 'Content',
        control: 'image-source',
        defaultValue: sampleProductImage,
      },
      productField('imageAlt', 'Alt text', sampleProductImageAlt),
      description('A hand-glazed stoneware mug with a generous handle.', 'Product details'),
    ],
  },
} satisfies Record<string, ComponentDefinition>

type CommerceComponentKeys = Record<keyof typeof commerceComponentDefinitions, true>

declare module '@ui-builder/core/componentRegistry' {
  // eslint-disable-next-line @typescript-eslint/no-empty-object-type -- Register the Commerce component keys.
  interface InstalledComponentKeys extends CommerceComponentKeys {}
}

export const commerceComponentSchemas = {
  storeSearch: {
    searchTarget: v.optional(v.pipe(v.string(), v.maxLength(128))),
    searchDelay: v.optional(v.pipe(numberBetween(0, 2000), v.integer())),
  },
}

export function commerceComponentFields(
  starter: typeof starterComponentDefinitions,
  general: typeof generalComponentDefinitions,
) {
  const [sectionLabel, anchor, sectionVariant] = general.sectionLink.fields

  const [label, ...buttonFields] = starter.button.fields
  const fullWidth = buttonFields.pop()!

  return {
    text: {
      ...starter.text,
      fields: [...starter.text.fields, select('productField', 'Product field', 'none', 'Behavior')],
    },
    button: {
      ...starter.button,
      fields: [
        label,
        ...buttonFields,
        select('bagCounter', 'Bag counter', 'inline'),
        select('bagBadgePosition', 'Badge position', 'top-right'),
        {
          key: 'bagBadgeColor',
          label: 'Badge color',
          section: 'Appearance',
          control: 'color',
          defaultValue: defaultBagBadgeColor,
        },
        fullWidth,
      ],
    },
    sectionLink: {
      ...general.sectionLink,
      fields: [
        sectionLabel,
        anchor,
        {
          key: 'targetCategory',
          label: 'Catalog category (optional)',
          section: 'Content',
          control: 'text',
          defaultValue: '',
        },
        sectionVariant,
      ],
    },
    image: {
      ...general.image,
      fields: [
        ...general.image.fields,
        toggle('opensProductDetails', 'Open product details on click', 'Behavior'),
        toggle('productGalleryImage', 'Use in product gallery', 'Behavior'),
      ],
    },
  } satisfies Record<string, ComponentDefinition>
}
