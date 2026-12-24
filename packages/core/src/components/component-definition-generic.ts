import {
  description,
  librarySampleImage,
  librarySampleImageAlt,
  select,
  selectOptions,
  text,
  toggle,
} from './component-field-metadata.ts'
import type { ComponentDefinition } from './component-definition-types.ts'

export const starterComponentDefinitions = {
  heading: {
    label: 'Heading',
    category: 'Essentials',
    fields: [
      text('Page heading'),
      select('headingLevel', 'Heading level', 'h3', 'Content'),
      select('size', 'Size', 'medium'),
      select('mobileHeadingSize', 'Mobile size', 'inherit'),
      select('align', 'Alignment', 'left'),
    ],
  },
  text: {
    label: 'Text',
    category: 'Essentials',
    fields: [
      text('Write something about this page.', 'Text', 'textarea'),
      select('size', 'Size', 'medium'),
      select('align', 'Alignment', 'left'),
      select('textStyle', 'Text color', 'normal'),
    ],
  },
  button: {
    label: 'Button',
    category: 'Essentials',
    fields: [
      text('Continue', 'Label'),
      {
        key: 'buttonIcon',
        label: 'Icon',
        section: 'Content',
        control: 'icon',
        defaultValue: '',
      },
      {
        key: 'imageSource',
        label: 'Tile image',
        section: 'Content',
        control: 'image-source',
        defaultValue: '',
      },
      select('buttonStyle', 'Variant', 'primary'),
      select('size', 'Size', 'medium'),
      toggle('fullWidth', 'Full width', 'Appearance'),
    ],
  },
  container: { label: 'Container', category: 'Essentials', fields: [text('')] },
  card: {
    label: 'Card',
    category: 'Content',
    fields: [
      text('Featured workshop', 'Title'),
      description('A short introduction to what you offer.'),
      select('cardStyle', 'Surface', 'elevated'),
      select('size', 'Padding', 'medium'),
      select('align', 'Alignment', 'left'),
    ],
  },
} satisfies Record<string, ComponentDefinition>

export const generalComponentDefinitions = {
  contactForm: {
    label: 'Contact form',
    category: 'Content',
    fields: [
      text('Contact us', 'Heading'),
      description('', 'Introduction'),
      select('contactLanguage', 'Form language', 'en', 'Content'),
    ],
  },
  badge: {
    label: 'Badge',
    category: 'Feedback',
    fields: [
      text('New', 'Label'),
      select('tone', 'Tone', 'success'),
      select('size', 'Size', 'medium'),
    ],
  },
  alert: {
    label: 'Alert',
    category: 'Feedback',
    fields: [
      text('Good to know', 'Title'),
      description('Share an update or an important detail with your visitors.', 'Message'),
      select('tone', 'Tone', 'info'),
      select('size', 'Spacing', 'medium'),
    ],
  },
  accordion: {
    label: 'Accordion',
    category: 'Content',
    fields: [
      text('What should I bring?', 'Question'),
      description('Add the details visitors will see when they open this item.', 'Answer'),
      toggle('initiallyOpen', 'Open by default', 'Behavior'),
    ],
  },
  image: {
    label: 'Image',
    category: 'Media',
    fields: [
      text(librarySampleImageAlt, 'Alt text'),
      {
        key: 'imageSource',
        label: 'Image URL',
        section: 'Content',
        control: 'image-source',
        defaultValue: librarySampleImage,
      },
      description('', 'Caption'),
      select('imageRatio', 'Aspect ratio', 'wide'),
      select('imageFit', 'Crop', 'cover'),
      toggle('transparentImage', 'Transparent frame', 'Appearance'),
    ],
  },
  avatar: {
    label: 'Avatar',
    category: 'Media',
    fields: [
      text('AT', 'Fallback initials'),
      {
        key: 'imageSource',
        label: 'Portrait URL',
        section: 'Content',
        control: 'image-source',
        defaultValue: '',
      },
    ],
  },
  quote: {
    label: 'Quote',
    category: 'Content',
    fields: [
      text('The best discoveries happen when we slow down.', 'Quote', 'textarea'),
      description('Workshop participant', 'Attribution'),
      {
        key: 'quoteDetail',
        label: 'Attribution detail',
        section: 'Content',
        control: 'text',
        defaultValue: '',
      },
      {
        key: 'imageSource',
        label: 'Avatar image URL',
        section: 'Content',
        control: 'image-source',
        defaultValue: '',
      },
      select('quoteStyle', 'Style', 'standard'),
      select('align', 'Alignment', 'left'),
    ],
  },
  statistic: {
    label: 'Statistic',
    category: 'Content',
    fields: [
      text('12', 'Value'),
      description('Sessions available', 'Label'),
      select('tone', 'Tone', 'neutral'),
      select('align', 'Alignment', 'left'),
    ],
  },
  list: {
    label: 'List',
    category: 'Content',
    fields: [
      text('Choose a session\nPack a notebook\nMeet at the entrance', 'List items', 'textarea'),
      select('listStyle', 'List style', 'bullets'),
      select('size', 'Size', 'medium'),
    ],
  },
  sectionLink: {
    label: 'Section link',
    category: 'Essentials',
    fields: [
      text('Shop the collection', 'Link label'),
      {
        key: 'sectionTarget',
        label: 'Target section anchor',
        section: 'Content',
        control: 'text',
        defaultValue: 'shop',
      },
      {
        ...select('buttonStyle', 'Variant', 'primary'),
        options: selectOptions.buttonStyle.filter(
          ({ value }) => value !== 'tile' && value !== 'text',
        ),
      },
    ],
  },
  divider: {
    label: 'Divider',
    category: 'Essentials',
    fields: [text('', 'Label (optional)'), select('dividerStyle', 'Line style', 'solid')],
  },
} satisfies Record<string, ComponentDefinition>
