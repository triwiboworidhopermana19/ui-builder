import type { WebExtensionComponent } from '@ui-builder/export-web-shared'
import type { VueExtensionComponent } from '@ui-builder/vue-runtime/extensions'
import { mountWeddingEntrance } from './wedding-entrance-runtime'
import WeddingEntrance from './WeddingEntrance.vue'
import styles from './wedding-entrance.css?raw'

const mount = mountWeddingEntrance.toString()
const entranceWeb: WebExtensionComponent = {
  styles,
  runtime: {
    html: mount,
    vue: `import type { RuntimeContext } from '../../extensions'\nconst mount: (context: RuntimeContext) => void = ${mount}\nexport default mount\n`,
  },
  render(context) {
    const { props, element } = context
    const doors = context.asset(props.doorArt)
    const venue = context.asset(props.venueArt)
    const motion = typeof props.entranceMotion === 'string' ? props.entranceMotion : 'cinematic'
    const alt = typeof props.artDescription === 'string' ? props.artDescription : ''

    return element(
      'div',
      {
        class: 'wedding-entrance',
        lang: 'id',
        'data-wedding-state': 'closed',
        'data-wedding-motion': motion,
        'data-wedding-scenes': String(props.animateScenes === true),
      },
      element(
        'div',
        { class: 'wedding-entrance-stage' },
        venue && element('img', { src: venue, alt }),
        element('div', { class: 'wedding-entrance-light', 'aria-hidden': 'true' }),
        ...['left', 'right'].map((side) =>
          element(
            'div',
            { class: `wedding-door wedding-door-${side}`, 'aria-hidden': 'true' },
            doors && element('img', { src: doors, alt: '' }),
          ),
        ),
      ),
      element('a', { class: 'wedding-entrance-link', href: '#wedding-salam' }, props.text),
    )
  },
}

export const weddingEntrance = {
  label: 'Wedding entrance',
  category: 'Media',
  fields: [
    {
      key: 'text',
      label: 'Open button label',
      section: 'Content',
      control: 'text',
      defaultValue: 'Buka undangan',
    },
    {
      key: 'entranceMotion',
      label: 'Door animation',
      section: 'Content',
      control: 'select',
      defaultValue: 'cinematic',
      options: [
        { value: 'cinematic', label: 'Slow swing (1.6 s)' },
        { value: 'quick', label: 'Quick swing (0.7 s)' },
        { value: 'instant', label: 'Instant' },
      ],
    },
    {
      key: 'animateScenes',
      label: 'Animate sections on scroll',
      section: 'Content',
      control: 'toggle',
      defaultValue: true,
    },
    {
      key: 'doorArt',
      label: 'Closed doors artwork',
      section: 'Content',
      control: 'image-source',
      defaultValue: '/library/wedding/carved-doors.webp',
    },
    {
      key: 'venueArt',
      label: 'Venue artwork',
      section: 'Content',
      control: 'image-source',
      defaultValue: '/library/wedding/illustrated-gate.webp',
    },
    {
      key: 'artDescription',
      label: 'Venue image description',
      section: 'Content',
      control: 'text',
      defaultValue: 'Ilustrasi gerbang pendopo Jawa dan bunga melati di bawah cahaya bulan',
    },
  ],
  component: WeddingEntrance,
  web: entranceWeb,
} satisfies VueExtensionComponent & { web: WebExtensionComponent }
