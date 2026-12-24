import type { EditorGuideTarget } from '../../src/features/editor/editor-guide'

type GuideLink = {
  id: string
  target: EditorGuideTarget
}

const editHeroHeading: GuideLink = {
  id: 'hero-heading',
  target: {
    kind: 'layer',
    layerId: 'studio-title',
    tab: 'content',
    control: 'component-text',
    instruction: 'Replace the hero heading in the highlighted Text field to update the canvas.',
  },
}

const faqSection: GuideLink = {
  id: 'faq-section',
  target: {
    kind: 'library',
    item: { kind: 'block', key: 'faq' },
    instruction: 'Choose Add FAQ section to insert it on the page. Use Undo to remove it.',
  },
}

function controlLink(control: string): GuideLink {
  return { id: control, target: { kind: 'control', control } }
}

const preview = controlLink('website-preview')
const mobile = controlLink('mobile-viewport')
const save = controlLink('save-project')
const importProject = controlLink('import-project')

const links = new Map<string, readonly GuideLink[]>([
  [
    'example-editor',
    [
      editHeroHeading,
      faqSection,
      preview,
      mobile,
      save,
      importProject,
      {
        id: 'mobile-heading',
        target: {
          kind: 'layer',
          layerId: 'studio-title',
          tab: 'design',
          control: 'layer-style-scope',
          instruction: 'Choose Mobile only in Apply styles to, then change the heading font size.',
        },
      },
    ],
  ],
  [
    'example-intro',
    [
      {
        id: 'sample-heading',
        target: { kind: 'layer', layerId: 'title', tab: 'content', control: 'component-text' },
      },
      importProject,
      {
        id: 'button-element',
        target: {
          kind: 'library',
          item: { kind: 'component', key: 'button' },
          instruction: 'Choose Add Button to insert a button, then select it to edit its action.',
        },
      },
    ],
  ],
  [
    'example-library',
    [
      {
        id: 'code-panel',
        target: { kind: 'library', item: { kind: 'component', key: 'code/panel' } },
      },
      faqSection,
    ],
  ],
  [
    'example-inventory',
    [
      preview,
      save,
      importProject,
      {
        id: 'stock-message',
        target: {
          kind: 'layer',
          layerId: 'warning',
          tab: 'content',
          control: 'component-text',
          instruction: 'Change Message to Ships tomorrow, then check the text in the Canvas.',
        },
      },
      {
        id: 'stock-notice',
        target: {
          kind: 'library',
          item: { kind: 'component', key: 'inventory/stock-notice' },
          instruction: 'Choose Add Stock notice to insert a layer with the default message.',
        },
      },
      {
        id: 'stock-low',
        target: {
          kind: 'layer',
          layerId: 'warning',
          tab: 'content',
          control: 'component-lowStock',
          instruction: 'Turn off Low stock to see the notice switch from amber to green.',
        },
      },
      {
        id: 'stock-photo',
        target: {
          kind: 'layer',
          layerId: 'warning',
          tab: 'content',
          control: 'component-photo',
          instruction: 'Enter an image URL in Photo and check the notice on the Canvas.',
        },
      },
    ],
  ],
  [
    'example-code-panel',
    [
      {
        id: 'edit-code',
        target: { kind: 'layer', layerId: 'template', tab: 'content', control: 'component-text' },
      },
      {
        id: 'wrap-lines',
        target: { kind: 'layer', layerId: 'template', tab: 'content', control: 'component-wrap' },
      },
    ],
  ],
  [
    'example-catalog',
    [
      {
        id: 'linked-product',
        target: {
          kind: 'layer',
          layerId: 'featured-mug',
          tab: 'content',
          control: 'catalog-product',
        },
      },
      {
        id: 'edit-product',
        target: {
          kind: 'layer',
          layerId: 'featured-mug',
          tab: 'content',
          control: 'edit-catalog-product',
        },
      },
    ],
  ],
  [
    'example-actions',
    [
      {
        id: 'button-destination',
        target: {
          kind: 'layer',
          layerId: 'studio-action',
          tab: 'actions',
          control: 'button-destination',
          instruction: 'Choose a destination for this button, then use Preview to test the link.',
        },
      },
      preview,
    ],
  ],
  [
    'example-panels',
    [
      editHeroHeading,
      {
        id: 'text-component',
        target: { kind: 'library', item: { kind: 'component', key: 'text' } },
      },
    ],
  ],
  [
    'example-layer-tree',
    [
      {
        id: 'welcome-layer',
        target: { kind: 'layer', layerId: 'welcome-panel' },
      },
      preview,
    ],
  ],
  [
    'example-responsive',
    [
      {
        id: 'stack-on-mobile',
        target: {
          kind: 'layer',
          layerId: 'feature-row',
          tab: 'design',
          control: 'stack-on-mobile',
          instruction: 'Change Stack on Mobile, then switch to the Mobile viewport to compare.',
        },
      },
      {
        id: 'skeleton-loader',
        target: {
          kind: 'layer',
          layerId: 'feature-row',
          tab: 'design',
          control: 'skeleton-loader',
          instruction:
            'Enable Skeleton loader, then turn on Show loading states in Editor preview.',
        },
      },
      {
        id: 'section-anchor',
        target: {
          kind: 'layer',
          layerId: 'feature-row',
          tab: 'design',
          control: 'section-anchor',
          instruction: 'Enter a Section anchor ID, such as example-my-page.',
        },
      },
      mobile,
    ],
  ],
  [
    'example-shared',
    [
      {
        id: 'shared-heading',
        target: { kind: 'layer', layerId: 'brand', tab: 'content', control: 'component-text' },
      },
      {
        id: 'reuse-page-sections',
        target: {
          kind: 'reuse',
          control: 'reuse-page-sections',
          instruction: 'Select a shared section on this page or add an available one.',
        },
      },
      {
        id: 'reuse-components',
        target: {
          kind: 'reuse',
          control: 'reuse-components',
          instruction: 'Choose Add copy to insert an instance of the saved Service card.',
        },
      },
    ],
  ],
  ['example-persistence', [editHeroHeading, save]],
  [
    'example-export',
    [
      controlLink('export-project'),
      preview,
      {
        id: 'project-checks',
        target: {
          kind: 'project-checks',
          instruction: 'Check this project for missing destinations or assets before exporting.',
        },
      },
    ],
  ],
])

export function editorGuideLinks(exampleId: string) {
  return links.get(exampleId) ?? []
}

export function editorGuideHref(editorUrl: URL, exampleId: string, focus: string) {
  const url = new URL(editorUrl)
  url.searchParams.set('example', exampleId)
  url.searchParams.set('focus', focus)

  return url.href
}
