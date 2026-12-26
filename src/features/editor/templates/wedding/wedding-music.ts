import { extensionApiVersion } from '@ui-builder/core'
import type { WebExtensionComponent } from '@ui-builder/export-web-shared'
import WeddingMusic from './WeddingMusic.vue'
import soundtrack from './invitation.mp3?inline'
import styles from './wedding.css?raw'
import { weddingEntrance } from './wedding-entrance'

const music: WebExtensionComponent = {
  styles,
  render({ props, element }) {
    return element(
      'div',
      { class: 'wedding-music', lang: 'id' },
      element('span', {}, props.text),
      element('audio', {
        'aria-label': props.text,
        src: soundtrack,
        controls: true,
        loop: true,
        preload: 'none',
      }),
    )
  },
}

export const weddingExtension = {
  id: 'wedding',
  apiVersion: extensionApiVersion,
  components: {
    entrance: weddingEntrance,
    music: {
      label: 'Wedding music',
      category: 'Media',
      fields: [
        {
          key: 'text',
          label: 'Label',
          section: 'Content',
          control: 'text',
          defaultValue: 'Musik pengiring',
        },
      ],
      component: WeddingMusic,
      web: music,
    },
  },
} as const
