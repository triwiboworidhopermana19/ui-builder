import type { BlockProps } from '@ui-builder/core/componentDefinitions'
import type { BlockTemplateNode } from '@ui-builder/core/layout'

export function productCardLayer(
  name: string,
  props: BlockProps,
  editorial = false,
): BlockTemplateNode {
  const {
    text,
    imageSource,
    imageAlt,
    maker,
    price,
    productCategory,
    productLabel,
    description,
    sku,
  } = props

  const buy: BlockTemplateNode = {
    name: 'Add to bag',
    type: 'productBuy',
    props: { text: 'Add to bag', sku },
  }

  return {
    name,
    type: 'container',
    props: {
      text: '',
      layout: 'product',
      productPresentation: editorial ? 'gallery' : 'card',
      padding: editorial ? 0 : 12,
      gap: editorial ? 4 : 8,
    },
    children: [
      {
        name: 'Product photo',
        type: 'image',
        props: {
          text: imageAlt ?? '',
          imageSource,
          imageFit: editorial ? 'contain' : 'cover',
          imageRatio: editorial ? 'gallery' : 'landscape',
          opensProductDetails: true,
        },
      },
      ...(productLabel
        ? [{ name: 'Product badge', type: 'badge', props: { text: productLabel } } as const]
        : []),
      {
        name: 'Name and price',
        type: 'container',
        props: { text: '', padding: 0, gap: 4, layout: 'inline' },
        children: [
          {
            name: 'Product name',
            type: 'heading',
            props: { text, headingLevel: 'h3', size: 'small' },
          },
          { name: 'Product price', type: 'productPrice', props: { text: price ?? '' } },
        ],
      },
      {
        name: 'Maker',
        type: 'text',
        props: { text: maker ?? '', size: 'small', textStyle: 'muted', productField: 'maker' },
      },
      { name: 'Category', type: 'productCategory', props: { text: productCategory ?? '' } },
      {
        name: 'Product details',
        type: 'container',
        props: { text: 'Product details', layout: 'productDetails', gap: 8, padding: 0 },
        children: [
          {
            name: 'Product description',
            type: 'text',
            props: { text: description ?? '', size: 'small' },
          },
          ...(editorial ? [buy] : []),
        ],
      },
      ...(editorial ? [] : [buy]),
    ],
  }
}

export function shoppingBagButtonProps(text = 'Bag'): BlockProps {
  return {
    text,
    action: { kind: 'openBag' },
    buttonIcon: 'shopping-bag',
    buttonStyle: 'outline',
    size: 'small',
    bagCounter: 'inline',
  }
}

export function storefrontHeaderLayer(
  text: string,
  placeholder: string,
): Extract<BlockTemplateNode, { type: 'container' }> {
  return {
    name: 'Storefront header',
    type: 'container',
    props: {
      text: '',
      layout: 'storeHeader',
      landmark: 'header',
      padding: 12,
      gap: 12,
      background: '#f9faf6',
    },
    children: [
      {
        name: 'Brand',
        type: 'container',
        props: { text: '', layout: 'inline', padding: 0, gap: 8 },
        children: [
          { name: 'Store icon', type: 'storeIcon', props: { text: 'storefront' } },
          {
            name: 'Store name',
            type: 'heading',
            props: { text, headingLevel: 'h1', size: 'small' },
          },
        ],
      },
      { name: 'Store search', type: 'storeSearch', props: { text: placeholder } },
      { name: 'Shopping bag', type: 'button', props: shoppingBagButtonProps() },
    ],
  }
}

export function catalogControls(
  title: string,
  categories: string[],
  editorial: boolean,
): BlockTemplateNode[] {
  const collectionChildren: BlockTemplateNode[] = []

  if (title || editorial) {
    collectionChildren.push({
      name: 'Collection heading',
      type: 'heading',
      props: {
        text: title || 'Shop the collection',
        headingLevel: 'h2',
        align: editorial ? 'center' : 'left',
      },
    })
  }

  collectionChildren.push({
    name: 'Results and view all',
    type: 'catalogResults',
    props: { text: 'View all', description: 'Show fewer' },
  })

  return [
    { name: 'Catalog search', type: 'storeSearch', props: { text: 'Name, maker, or material' } },
    {
      name: 'Category filters',
      type: 'container',
      props: { text: '', padding: 0, gap: 8, layout: 'inline', inlineOverflow: 'mobile' },
      children: [
        {
          name: 'All products',
          type: 'catalogCategory',
          props: { text: 'All products', targetCategory: '' },
        },
        ...categories.map((category): BlockTemplateNode => ({
          name: `Filter · ${category}`,
          type: 'catalogCategory',
          props: { text: category, targetCategory: category },
        })),
      ],
    },
    {
      name: 'Collection information',
      type: 'container',
      props: { text: '', padding: 0, gap: 8 },
      children: collectionChildren,
    },
  ]
}
