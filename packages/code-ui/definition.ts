import { extensionApiVersion, type BuilderExtension } from '@ui-builder/core'
import type { WebExtensions } from '@ui-builder/export-web-shared'
import { codePanelWeb } from './code-panel-web.ts'
import { codeLanguages } from './code-syntax.ts'
import { codeWorkspaceWeb } from './code-workspace-web.ts'
import { fileTreeWeb } from './file-tree-web.ts'

export { codePanelWeb } from './code-panel-web.ts'

export const codeDefinition = {
  id: 'code',
  apiVersion: extensionApiVersion,
  components: {
    panel: {
      label: 'Code panel',
      category: 'Content',
      fields: [
        {
          key: 'text',
          label: 'Code',
          section: 'Content',
          control: 'textarea',
          defaultValue: 'npm run dev',
        },
        {
          key: 'caption',
          label: 'Caption',
          section: 'Content',
          control: 'text',
          defaultValue: 'Example',
        },
        {
          key: 'language',
          label: 'Language',
          section: 'Content',
          control: 'select',
          defaultValue: 'plain',
          options: codeLanguages.map(({ value, label }) => ({ value, label })),
        },
        {
          key: 'wrap',
          label: 'Wrap long lines',
          section: 'Appearance',
          control: 'toggle',
          defaultValue: false,
        },
      ],
    },
    'file-tree': {
      label: 'File tree',
      category: 'Content',
      fields: [
        {
          key: 'text',
          label: 'Paths (one per line)',
          section: 'Content',
          control: 'textarea',
          defaultValue: 'src/App.vue\nsrc/components/Header.vue\nREADME.md',
        },
        {
          key: 'caption',
          label: 'Caption',
          section: 'Content',
          control: 'text',
          defaultValue: 'Project files',
        },
        {
          key: 'highlightPath',
          label: 'Highlight path',
          section: 'Content',
          control: 'text',
          defaultValue: '',
        },
        {
          key: 'expanded',
          label: 'Expand folders by default',
          section: 'Appearance',
          control: 'toggle',
          defaultValue: true,
        },
      ],
    },
    workspace: {
      label: 'Code workspace',
      category: 'Content',
      fields: [
        {
          key: 'text',
          label: 'Files (JSON)',
          section: 'Content',
          control: 'textarea',
          defaultValue: JSON.stringify(
            [
              { path: 'src/main.ts', text: 'export const appName = "My app"\n' },
              { path: 'README.md', text: '# My app\n\nRun npm run dev to start the project.\n' },
            ],
            null,
            2,
          ),
        },
        {
          key: 'caption',
          label: 'Caption',
          section: 'Content',
          control: 'text',
          defaultValue: 'Project files',
        },
        {
          key: 'initialPath',
          label: 'File to open first',
          section: 'Content',
          control: 'text',
          defaultValue: '',
        },
        {
          key: 'wrap',
          label: 'Wrap long lines',
          section: 'Appearance',
          control: 'toggle',
          defaultValue: false,
        },
      ],
    },
  },
} satisfies BuilderExtension

export const codeWebRenderers = {
  'code/panel': codePanelWeb,
  'code/file-tree': fileTreeWeb,
  'code/workspace': codeWorkspaceWeb,
} as const satisfies WebExtensions
