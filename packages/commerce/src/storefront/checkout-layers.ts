import type { BlockTemplate, BlockTemplateNode } from '@ui-builder/core/library'
import type { LayoutNode } from '@ui-builder/core/layout'

export function hasCheckout(nodes: LayoutNode[]): boolean {
  return nodes.some(
    (node) =>
      node.type === 'checkoutForm' || (node.type === 'container' && hasCheckout(node.children)),
  )
}

export function isOrderSummaryPanel(node: LayoutNode) {
  return (
    node.type === 'container' &&
    !node.props.text &&
    node.children.some((child) => child.type === 'orderTotals') &&
    node.children.every(
      (child) =>
        child.type === 'orderTotals' ||
        (child.type === 'button' && child.props.action?.kind === 'checkout'),
    )
  )
}

const summary = {
  name: 'Order summary panel',
  type: 'container',
  props: { text: '', layout: 'column', gap: 16, padding: 20, background: '#f4f7f3' },
  children: [{ name: 'Order totals', type: 'orderTotals', props: { text: 'Order summary' } }],
} satisfies BlockTemplateNode

export const shoppingBagPage: BlockTemplate = {
  label: 'Shopping bag page',
  description: 'Editable cart items, order totals, and a checkout button.',
  root: {
    name: 'Shopping bag',
    type: 'container',
    props: { text: '', layout: 'column', padding: 16, gap: 20, landmark: 'section' },
    children: [
      {
        name: 'Page title',
        type: 'heading',
        props: { text: 'Your shopping bag', headingLevel: 'h1' },
      },
      {
        name: 'Bag layout',
        type: 'container',
        props: { text: '', layout: 'split', padding: 0, gap: 20 },
        children: [
          {
            name: 'Items panel',
            type: 'container',
            props: { text: '', layout: 'column', gap: 12, padding: 0 },
            children: [
              { name: 'Cart items', type: 'cartItems', props: { text: 'Your bag is empty.' } },
              {
                name: 'Continue shopping',
                type: 'button',
                props: {
                  text: 'Continue shopping',
                  action: { kind: 'back' },
                  buttonStyle: 'outline',
                },
              },
            ],
          },
          {
            ...summary,
            children: [
              ...summary.children,
              {
                name: 'Checkout button',
                type: 'button',
                props: { text: 'Go to checkout', action: { kind: 'checkout' }, fullWidth: true },
              },
            ],
          },
        ],
      },
    ],
  },
}

export const checkoutPage: BlockTemplate = {
  label: 'Checkout page',
  description: 'Editable delivery form, pay-on-delivery order summary, and back button.',
  root: {
    name: 'Checkout',
    type: 'container',
    props: { text: '', layout: 'column', padding: 0, gap: 20, landmark: 'section' },
    children: [
      {
        name: 'Back to bag',
        type: 'button',
        props: {
          text: 'Back to bag',
          action: { kind: 'back' },
          buttonStyle: 'text',
          buttonIcon: 'arrow-left',
        },
      },
      { name: 'Page title', type: 'heading', props: { text: 'Checkout', headingLevel: 'h1' } },
      {
        name: 'Checkout layout',
        type: 'container',
        props: { text: '', layout: 'split', padding: 0, gap: 20 },
        children: [
          {
            name: 'Delivery panel',
            type: 'container',
            props: { text: '', layout: 'column', padding: 0, gap: 12 },
            children: [
              {
                name: 'Form title',
                type: 'heading',
                props: { text: 'Delivery details', headingLevel: 'h2', size: 'small' },
              },
              {
                name: 'Delivery form',
                type: 'checkoutForm',
                props: { text: 'Place order', description: 'Payment method' },
              },
            ],
          },
          summary,
        ],
      },
    ],
  },
}
