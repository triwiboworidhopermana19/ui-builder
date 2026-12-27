import { createBlock } from '@ui-builder/project-preset/library'
import { editorStarter } from './editor-starter'
import { storefrontExample, tableDateRangeExample } from './feature-examples'

export const introEditedHeading = 'My first page'

const intro = {
  version: 1,
  nodes: [
    { id: 'title', type: 'heading', props: { text: 'Hello, UI Builder', headingLevel: 'h1' } },
    {
      id: 'intro',
      type: 'text',
      props: { text: 'Open Source to see the layers behind this page.' },
    },
    {
      id: 'questions',
      type: 'accordion',
      props: {
        text: 'What is a layer?',
        description: 'A layer stores a component key and its properties.',
      },
    },
  ],
}

const codePanel = {
  id: 'template',
  name: 'Vue template',
  type: 'code/panel',
  props: {
    text: '<template>\n  <h1>Hello, Builder</h1>\n</template>',
    caption: 'Vue template',
    language: 'markup',
  },
}

const componentLibrary = {
  version: 1,
  nodes: [{ id: 'recipes', type: 'heading', props: { text: 'Code recipes' } }, codePanel],
}

let faqLayerId = 0
const faqBlock = createBlock('faq', () => `faq-${++faqLayerId}`)
export const faqAvailabilityLayerId = 'faq-availability'
if (faqBlock?.type === 'container') {
  const availability = faqBlock.children.find(({ name }) => name === 'Availability')

  if (availability) {
    availability.id = faqAvailabilityLayerId
  }
}
const faq = {
  version: 1,
  nodes: [faqBlock],
}

const reusableCard = {
  version: 1,
  nodes: [
    {
      id: 'delivery-card',
      name: 'Delivery card',
      type: 'card',
      props: { text: 'Delivery', description: 'Orders ship within two business days.' },
    },
  ],
}

const readyToShip = {
  id: 'available',
  type: 'inventory/stock-notice',
  props: { text: 'Ready to ship', lowStock: false, photo: '' },
}

const stockNotice = { version: 1, nodes: [{ ...readyToShip, name: 'Stock notice' }] }

const inventory = {
  version: 2,
  homePageId: 'low-stock',
  pages: [
    {
      version: 1,
      id: 'low-stock',
      slug: 'low-stock',
      name: 'Low stock',
      nodes: [
        {
          id: 'warning',
          type: 'inventory/stock-notice',
          props: { text: 'Only 2 left in stock', lowStock: true, photo: '' },
        },
      ],
    },
    {
      version: 1,
      id: 'in-stock',
      slug: 'in-stock',
      name: 'In stock',
      nodes: [readyToShip],
    },
  ],
}

const responsive = {
  version: 1,
  nodes: [
    {
      id: 'feature-row',
      type: 'container',
      props: { text: '', layout: 'row', stackOnMobile: true, gap: 16, padding: 8 },
      children: [
        {
          id: 'draft',
          type: 'card',
          props: { text: 'Compose a page', description: 'Arrange layers into rows or columns.' },
        },
        {
          id: 'preview',
          type: 'card',
          props: {
            text: 'Preview at each width',
            description: 'Switch the preview from Full width to Mobile.',
          },
        },
      ],
    },
  ],
}

const shared = {
  version: 2,
  homePageId: 'home',
  reusableComponents: [
    {
      id: 'service-card',
      name: 'Service card',
      root: {
        id: 'service-card-main',
        type: 'card',
        props: { text: 'Design systems', description: 'Reusable components with clear rules.' },
      },
    },
  ],
  sharedSections: [
    {
      id: 'site-header',
      type: 'container',
      props: { text: '', landmark: 'header', background: '#eaf6f0' },
      children: [{ id: 'brand', type: 'heading', props: { text: 'Shared studio header' } }],
    },
  ],
  pages: [
    {
      id: 'home',
      name: 'Home',
      slug: 'home',
      version: 1,
      nodes: [
        { sharedSectionId: 'site-header' },
        { id: 'home-copy', type: 'text', props: { text: 'This is the home page.' } },
      ],
    },
    {
      id: 'about',
      name: 'About',
      slug: 'about',
      version: 1,
      nodes: [
        { sharedSectionId: 'site-header' },
        { id: 'about-copy', type: 'text', props: { text: 'The About page uses the same header.' } },
      ],
    },
  ],
}

const layerTree = {
  version: 1,
  nodes: [
    {
      id: 'welcome-panel',
      type: 'container',
      props: { text: '', background: '#eaf6f0', gap: 12, padding: 16 },
      children: [
        { id: 'welcome-title', type: 'heading', props: { text: 'Welcome panel' } },
        {
          id: 'welcome-details',
          type: 'accordion',
          props: {
            text: 'What belongs to this container?',
            description: 'The heading and this disclosure are children of the same parent layer.',
          },
        },
      ],
    },
  ],
}

function catalogCard(id: string) {
  return {
    id,
    type: 'container',
    props: { text: '', layout: 'product', catalogProductId: 'studio-mug' },
    children: [
      { id: id + '-name', type: 'heading', props: { text: '' } },
      { id: id + '-category', type: 'productCategory', props: { text: '' } },
      { id: id + '-price', type: 'productPrice', props: { text: '' } },
    ],
  }
}

const catalog = {
  version: 2,
  homePageId: 'featured',
  products: [
    {
      id: 'studio-mug',
      slug: 'studio-mug',
      sku: 'STUDIO-MUG',
      name: 'Studio Mug',
      maker: 'Studio Goods',
      category: 'Ceramics',
      price: '$24.00',
      description: 'A stoneware mug for everyday use.',
      badge: '',
      photo: { source: '', alt: '' },
      gallery: [],
    },
  ],
  pages: [
    {
      version: 1,
      id: 'featured',
      slug: 'featured',
      name: 'Featured product',
      nodes: [
        { id: 'featured-title', type: 'heading', props: { text: 'Featured product' } },
        catalogCard('featured-mug'),
      ],
    },
    {
      version: 1,
      id: 'catalog',
      slug: 'catalog',
      name: 'Catalog',
      nodes: [
        { id: 'catalog-title', type: 'heading', props: { text: 'Catalog' } },
        catalogCard('catalog-mug'),
      ],
    },
  ],
}

export const examples: ReadonlyMap<string, unknown> = new Map<string, unknown>([
  ['example-editor', editorStarter],
  ['example-actions', editorStarter],
  ['example-persistence', editorStarter],
  ['example-panels', editorStarter],
  ['example-intro', intro],
  ['example-library', componentLibrary],
  ['example-library-blocks', faq],
  ['example-library-reuse', reusableCard],
  ['example-stock-message', stockNotice],
  ['example-stock-assets', stockNotice],
  ['example-inventory', inventory],
  ['example-responsive', responsive],
  ['example-shared', shared],
  ['example-layer-tree', layerTree],
  ['example-export', layerTree],
  ['example-catalog', catalog],
  ['example-storefront-header', storefrontExample],
  ['example-table-date-range', tableDateRangeExample],
  ['example-code-panel', { version: 1, nodes: [codePanel] }],
])
