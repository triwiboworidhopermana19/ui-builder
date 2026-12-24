import { extensionApiVersion, type BuilderExtension } from '@ui-builder/core'
import type { WebExtensionComponent } from '@ui-builder/export-web-shared'
import type { VueExtensionComponent } from '@ui-builder/vue-runtime/extensions'
import StockNoticeBlock from './StockNoticeBlock.vue'
import styles from './stock-notice.css?raw'

type InventoryComponent = VueExtensionComponent & { web: WebExtensionComponent }

export const inventoryExtension = {
  id: 'inventory',
  apiVersion: extensionApiVersion,
  components: {
    'stock-notice': {
      label: 'Stock notice',
      category: 'Inventory',
      fields: [
        {
          key: 'text',
          label: 'Message',
          section: 'Content',
          control: 'text',
          defaultValue: 'Ready to ship',
        },
        {
          key: 'lowStock',
          label: 'Low stock',
          section: 'Appearance',
          control: 'toggle',
          defaultValue: false,
        },
        {
          key: 'photo',
          label: 'Photo',
          section: 'Content',
          control: 'image-source',
          defaultValue: '',
        },
      ],
      component: StockNoticeBlock,
      web: {
        styles,
        render(context) {
          const { props, element } = context
          const photo = context.asset(props.photo)

          return element(
            'aside',
            { class: 'inventory-stock-notice', 'data-low-stock': String(props.lowStock === true) },
            photo ? element('img', { src: photo, alt: '' }) : undefined,
            element('p', {}, props.text),
          )
        },
      },
    },
  },
} satisfies BuilderExtension<InventoryComponent>
