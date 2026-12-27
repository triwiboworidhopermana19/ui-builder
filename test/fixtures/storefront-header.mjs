import { flattenStorefrontLayers } from '@ui-builder/commerce/marketplaceLayers'

import { createProject } from '@ui-builder/project-preset'
import { createBlock } from '@ui-builder/project-preset/library'

export function storefrontHeaderProject() {
  let index = 0
  const id = () => `storefront-layer-${++index}`
  const header = createBlock('storefrontHeader', id)
  const [primary] = header.children
  const [, , account, bag] = primary.children

  account.props.action = { kind: 'page', target: 'account' }
  bag.props.action.target = 'bag'

  const project = createProject({
    version: 1,
    nodes: [header, createBlock('marketplace', id)],
  })
  project.homePageId = 'fieldwork'
  project.pages[0].id = project.homePageId
  project.pages[0].name = 'Fieldwork Market'

  const shoppingBag = createBlock('shoppingBagPage', id)
  const checkoutLink = flattenStorefrontLayers(shoppingBag.children).find(
    (child) => child.props.action?.kind === 'checkout',
  )
  checkoutLink.props.action.target = 'checkout'
  project.pages.push(
    { version: 1, id: 'bag', name: 'Bag', slug: 'bag', nodes: [shoppingBag] },
    {
      version: 1,
      id: 'checkout',
      name: 'Checkout',
      slug: 'checkout',
      nodes: [createBlock('checkoutPage', id)],
    },
    {
      version: 1,
      id: 'account',
      name: 'Account',
      slug: 'account',
      nodes: [{ id: id(), type: 'heading', props: { text: 'Your Fieldwork account' } }],
    },
  )

  return project
}
