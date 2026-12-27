import { flattenLayoutNodes } from '@ui-builder/core/layout'
import { createProject } from '@ui-builder/project-preset'
import { createBlock } from '@ui-builder/project-preset/library'

function createStorefrontExample() {
  let index = 0
  const nextId = () => `storefront-${++index}`
  const header = createBlock('storefrontHeader', nextId)
  const marketplace = createBlock('marketplace', nextId)
  const bag = createBlock('shoppingBagPage', nextId)
  const checkout = createBlock('checkoutPage', nextId)

  if (!header || !marketplace || !bag || !checkout) {
    throw new Error('The storefront example requires the built-in Commerce blocks.')
  }

  for (const node of flattenLayoutNodes([header, bag])) {
    if (node.type === 'deliveryLocation') {
      node.id = 'example-delivery-location'
    }

    if (node.type !== 'button') {
      continue
    }

    if (node.name === 'Account') {
      node.props.action = { kind: 'page', target: 'account' }
    }

    if (node.props.action?.kind === 'openBag') {
      node.props.action.target = 'bag'
    }

    if (node.props.action?.kind === 'checkout') {
      node.props.action.target = 'checkout'
    }
  }

  const project = createProject({ version: 1, nodes: [header, marketplace] })
  project.pages[0].name = 'Shop'
  project.pages.push(
    { version: 1, id: 'bag', slug: 'bag', name: 'Bag', nodes: [bag] },
    { version: 1, id: 'checkout', slug: 'checkout', name: 'Checkout', nodes: [checkout] },
    {
      version: 1,
      id: 'account',
      slug: 'account',
      name: 'Account',
      nodes: [{ id: nextId(), type: 'heading', props: { text: 'Your Fieldwork account' } }],
    },
  )
  return project
}

export const storefrontExample = createStorefrontExample()

export const tableDateRangeExample = {
  version: 1,
  nodes: [
    {
      id: 'orders',
      type: 'container',
      props: { text: 'Orders', layout: 'tablePanel' },
      children: [
        {
          id: 'order-search',
          type: 'tableSearch',
          props: { text: 'Search orders', searchTarget: 'orders' },
        },
        {
          id: 'order-date-range',
          type: 'tableDateRangePicker',
          props: { text: 'Order date', dateFilterLabel: 'Order dates', dateFilterTimeZone: 'UTC' },
        },
        {
          id: 'order-table',
          type: 'dataTable',
          props: {
            text: 'Orders',
            bareData: true,
            dashboardTable: 'manual',
            dataRows: [
              'Order date | Product | Status',
              '2026-04-07 | Linen napkins | Shipped',
              '2026-04-08 | Studio mug | Paid',
              '2026-04-12 | Table lamp | Paid',
              '2026-04-14 | Woven basket | Pending',
            ].join('\n'),
          },
        },
      ],
    },
  ],
}
