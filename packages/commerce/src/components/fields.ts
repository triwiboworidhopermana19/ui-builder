import { createSelectField, selectOptions as basicChoices } from '@ui-builder/core/componentFields'

const commerceChoices = {
  reviewRating: [
    { value: '5', label: '5 stars' },
    { value: '4', label: '4 stars' },
    { value: '3', label: '3 stars' },
    { value: '2', label: '2 stars' },
    { value: '1', label: '1 star' },
  ],
  productField: [
    { value: 'none', label: 'None' },
    { value: 'maker', label: 'Maker' },
  ],
  bagCounter: [
    { value: 'inline', label: 'Inside button' },
    { value: 'badge', label: 'Badge' },
    { value: 'hidden', label: 'Hidden' },
  ],
  bagBadgePosition: [
    { value: 'top-right', label: 'Top right' },
    { value: 'top-left', label: 'Top left' },
    { value: 'bottom-right', label: 'Bottom right' },
    { value: 'bottom-left', label: 'Bottom left' },
  ],
} as const

type CommerceChoices = typeof commerceChoices

declare module '@ui-builder/core/componentFields' {
  // eslint-disable-next-line @typescript-eslint/no-empty-object-type -- Register the Commerce choice sets.
  interface FeatureSelectOptions extends CommerceChoices {}

  interface FeatureBlockProps {
    bagBadgeColor?: string
    countdownEnd?: string
    maker?: string
    price?: string
    productCategory?: string
    productLabel?: string
    sku?: string
    targetCategory?: string
    opensProductDetails?: boolean
    productGalleryImage?: boolean
    reviewDate?: string
    reviewTopic?: string
    exampleReview?: boolean
  }
}

export const commerceSelect = createSelectField({ ...basicChoices, ...commerceChoices })
