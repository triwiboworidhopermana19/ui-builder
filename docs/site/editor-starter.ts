export const editorStarter = {
  version: 2,
  homePageId: 'home',
  sharedSections: [
    {
      id: 'studio-header',
      name: 'Studio navigation',
      type: 'container',
      props: { text: '', layout: 'toolbar', landmark: 'header', padding: 16 },
      children: [
        { id: 'brand', type: 'heading', props: { text: 'Field Notes Studio', headingLevel: 'h2' } },
        {
          id: 'nav-home',
          type: 'button',
          props: { text: 'Home', buttonStyle: 'text', action: { kind: 'page', target: 'home' } },
        },
        {
          id: 'nav-work',
          type: 'button',
          props: {
            text: 'Our work',
            buttonStyle: 'text',
            action: { kind: 'page', target: 'work' },
          },
        },
      ],
    },
  ],
  pages: [
    {
      version: 1,
      id: 'home',
      name: 'Home',
      slug: 'home',
      nodes: [
        { sharedSectionId: 'studio-header' },
        {
          id: 'studio-hero',
          name: 'Studio hero',
          type: 'container',
          props: { text: '', layout: 'column', gap: 16, padding: 0 },
          style: {
            base: { fill: '#18284a', padding: { top: 32, right: 32, bottom: 32, left: 32 } },
            mobile: { padding: { top: 24, right: 20, bottom: 24, left: 20 } },
          },
          children: [
            {
              id: 'studio-kicker',
              type: 'text',
              props: { text: 'INDEPENDENT DESIGN STUDIO' },
              style: { base: { textColor: '#bbd8ff', fontSize: 14, fontWeight: 700 } },
            },
            {
              id: 'studio-title',
              name: 'Hero heading',
              type: 'heading',
              props: { text: 'Make room for good ideas.', headingLevel: 'h1' },
              style: { base: { textColor: '#ffffff', fontSize: 42 }, mobile: { fontSize: 30 } },
            },
            {
              id: 'studio-description',
              type: 'text',
              props: {
                text: 'We design clear, welcoming websites for people doing thoughtful work.',
              },
              style: { base: { textColor: '#e2ecff', fontSize: 17 } },
            },
            {
              id: 'studio-action',
              type: 'button',
              props: {
                text: 'Explore our work',
                buttonStyle: 'primary',
                action: { kind: 'page', target: 'work' },
              },
            },
          ],
        },
        {
          id: 'studio-services',
          name: 'Service cards',
          type: 'container',
          props: { text: '', layout: 'row', gap: 12, padding: 0, stackOnMobile: true },
          children: [
            {
              id: 'studio-web',
              type: 'card',
              props: {
                text: 'Websites',
                description: 'Editorial layouts that are easy to browse.',
              },
            },
            {
              id: 'studio-systems',
              type: 'card',
              props: {
                text: 'Design systems',
                description: 'Reusable components with clear rules.',
              },
            },
            {
              id: 'studio-content',
              type: 'card',
              props: {
                text: 'Content design',
                description: 'Practical guides for teams and readers.',
              },
            },
          ],
        },
      ],
    },
    {
      version: 1,
      id: 'work',
      name: 'Our work',
      slug: 'work',
      nodes: [
        { sharedSectionId: 'studio-header' },
        { id: 'work-title', type: 'heading', props: { text: 'Our work', headingLevel: 'h1' } },
        {
          id: 'work-case-study',
          type: 'card',
          props: {
            text: 'A website for a local print studio',
            description: 'A small, fast portfolio built with the same navigation as the home page.',
          },
        },
        {
          id: 'work-details',
          type: 'accordion',
          props: {
            text: 'What did the studio need?',
            description: 'A place to share recent work and explain how to commission a print.',
          },
        },
      ],
    },
  ],
}
