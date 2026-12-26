import { librarySampleImage, librarySampleImageAlt } from '@ui-builder/core/componentDefinitions'
import type { BlockTemplate } from '@ui-builder/core/library'

export const landingTemplates = {
  hero: {
    label: 'Hero section',
    description: 'A page title, short introduction, and button.',
    root: {
      name: 'Hero section',
      type: 'container',
      props: { text: '', padding: 24, gap: 12, background: '#eef3ef', landmark: 'section' },
      children: [
        {
          name: 'Headline',
          type: 'heading',
          props: { text: 'Welcome to our site', headingLevel: 'h1' },
        },
        {
          name: 'Introduction',
          type: 'text',
          props: { text: 'Tell visitors what you do and how you can help.' },
        },
        { name: 'Call to action', type: 'button', props: { text: 'Learn more' } },
      ],
    },
  },
  features: {
    label: 'Feature grid',
    description: 'An introduction and two side-by-side cards.',
    root: {
      name: 'Feature grid',
      type: 'container',
      props: { text: '', padding: 12, gap: 12, background: '#eef3ef' },
      children: [
        {
          name: 'Feature heading',
          type: 'heading',
          props: { text: 'Designed for the way you work' },
        },
        {
          name: 'Feature introduction',
          type: 'text',
          props: { text: 'Give visitors a quick look at your most useful features.' },
        },
        {
          name: 'Feature cards',
          type: 'container',
          props: { text: '', layout: 'row', stackOnMobile: true, padding: 0, gap: 10 },
          children: [
            {
              name: 'First feature',
              type: 'card',
              props: {
                text: 'Start quickly',
                description: 'Get from a blank page to a first draft.',
              },
            },
            {
              name: 'Second feature',
              type: 'card',
              props: {
                text: 'Make it yours',
                description: 'Adjust the details to fit your audience.',
              },
            },
          ],
        },
      ],
    },
  },
  faq: {
    label: 'FAQ section',
    description: 'A heading and three expandable answers.',
    root: {
      name: 'FAQ section',
      type: 'container',
      props: { text: '', padding: 12, gap: 10 },
      children: [
        { name: 'FAQ heading', type: 'heading', props: { text: 'Frequently asked questions' } },
        {
          name: 'Getting started',
          type: 'accordion',
          props: {
            text: 'How do I get started?',
            description: 'Start with a short overview, then point readers to their first step.',
          },
        },
        {
          name: 'Availability',
          type: 'accordion',
          props: {
            text: 'When is it available?',
            description: 'Add your dates, hours, or release schedule here.',
          },
        },
        {
          name: 'Support',
          type: 'accordion',
          props: {
            text: 'Where can I get help?',
            description: 'Tell readers how to reach you and when to expect a reply.',
          },
        },
      ],
    },
  },
  announcement: {
    label: 'Announcement',
    description: 'A status badge, headline, and callout.',
    root: {
      name: 'Announcement',
      type: 'container',
      props: { text: '', padding: 16, gap: 10, background: '#f3f6f0' },
      children: [
        {
          name: 'Announcement badge',
          type: 'badge',
          props: { text: 'Now available', tone: 'success' },
        },
        { name: 'Announcement heading', type: 'heading', props: { text: 'Share what’s new' } },
        {
          name: 'Announcement details',
          type: 'alert',
          props: {
            text: 'What to know',
            description: 'Explain what changed, who it affects, and what to do next.',
            tone: 'info',
          },
        },
      ],
    },
  },
  spotlight: {
    label: 'Photo spotlight',
    description: 'An editorial image beside a heading and quote.',
    root: {
      name: 'Photo spotlight',
      type: 'container',
      props: {
        text: '',
        layout: 'row',
        stackOnMobile: true,
        padding: 12,
        gap: 12,
        background: '#eef3ef',
      },
      children: [
        {
          name: 'Coastal trail photo',
          type: 'image',
          props: {
            text: librarySampleImageAlt,
            imageSource: librarySampleImage,
            description: 'Morning on the coast',
          },
        },
        {
          name: 'Spotlight copy',
          type: 'container',
          props: { text: '', padding: 4, gap: 10 },
          children: [
            {
              name: 'Spotlight heading',
              type: 'heading',
              props: { text: 'Take the scenic route', headingLevel: 'h2' },
            },
            {
              name: 'Spotlight introduction',
              type: 'text',
              props: { text: 'Follow the boardwalk for a quiet walk above the cove.' },
            },
            {
              name: 'Spotlight quote',
              type: 'quote',
              props: {
                text: 'The best discoveries happen when we slow down.',
                description: 'Trail journal',
              },
            },
          ],
        },
      ],
    },
  },
  results: {
    label: 'Results summary',
    description: 'A short introduction and two side-by-side statistics.',
    root: {
      name: 'Results summary',
      type: 'container',
      props: { text: '', padding: 12, gap: 10 },
      children: [
        {
          name: 'Results heading',
          type: 'heading',
          props: { text: 'This season at a glance', headingLevel: 'h2' },
        },
        {
          name: 'Results introduction',
          type: 'text',
          props: { text: 'See how the workshop series grew this season.' },
        },
        {
          name: 'Statistics row',
          type: 'container',
          props: { text: '', layout: 'row', stackOnMobile: true, padding: 0, gap: 10 },
          children: [
            {
              name: 'Sessions hosted',
              type: 'statistic',
              props: { text: '12', description: 'Sessions hosted', tone: 'info' },
            },
            {
              name: 'Participants welcomed',
              type: 'statistic',
              props: { text: '48', description: 'Participants welcomed', tone: 'success' },
            },
          ],
        },
      ],
    },
  },
  gettingStarted: {
    label: 'Getting started',
    description: 'A numbered list with a section divider and reminder.',
    root: {
      name: 'Getting started',
      type: 'container',
      props: { text: '', padding: 16, gap: 10, background: '#f3f6f0' },
      children: [
        {
          name: 'Getting started heading',
          type: 'heading',
          props: { text: 'Plan your visit', headingLevel: 'h2' },
        },
        { name: 'Checklist divider', type: 'divider', props: { text: 'Before you go' } },
        {
          name: 'Visit checklist',
          type: 'list',
          props: {
            text: 'Choose a workshop session\nPack a notebook and pencil\nMeet at the garden entrance',
            listStyle: 'numbers',
          },
        },
        {
          name: 'Arrival reminder',
          type: 'alert',
          props: {
            text: 'Arrival',
            description: 'Allow ten minutes to check in before your session.',
            tone: 'info',
          },
        },
      ],
    },
  },
} satisfies Record<string, BlockTemplate>
