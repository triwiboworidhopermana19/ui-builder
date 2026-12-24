import { readFile } from 'node:fs/promises'
import { createProject } from '@ui-builder/project-preset'
import { runtimeFeatures } from '@ui-builder/export-web-shared'
import { exportProject } from '@ui-builder/codegen'
import { prepareEditorProject } from '../../src/features/editor/export/prepare-project.ts'

export function exportEditorProject(project, adapter, options) {
  return exportProject(project, adapter, { prepareProject: prepareEditorProject, ...options })
}

export const headingProject = createProject({
  version: 1,
  nodes: [{ id: 'hero', name: 'Hero', type: 'heading', props: { text: 'Hello world' } }],
})

export const readWebAsset = (file) =>
  readFile(new URL(import.meta.resolve(`@ui-builder/export-web-shared/assets/${file}`)), 'utf8')

export const webResources = {
  async loadRuntime() {
    return {
      styles: (await readWebAsset('site.css')) + (await readWebAsset('storefront-listing.css')),
      interactions: Object.fromEntries(
        await Promise.all(
          ['core', ...runtimeFeatures].map(async (name) => [
            name,
            await readWebAsset(`runtime/${name}.js`),
          ]),
        ),
      ),
    }
  },
}
