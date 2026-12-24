import { createApp } from 'vue'
import { parseProjectJson } from '@ui-builder/project-preset'
import App from '../../../src/App.vue'
import { editorExtensions } from '../../../src/features/editor/builder-extensions'
import { editorGuideLinks } from '../guide-links'
import { examples } from '../playground-examples'
import { guideWebsitePresentation } from './guide-presentation'

const params = new URLSearchParams(location.search)
const exampleId = params.get('example') ?? 'example-editor'
const guide = editorGuideLinks(exampleId).find(({ id }) => id === params.get('focus'))
const opensGuide = params.get('project') === 'technical-docs'
const websitePreview = window.parent !== window && params.has('website-preview')

async function loadProject() {
  if (opensGuide) {
    const response = await fetch('./technical-docs.json')

    if (!response.ok) {
      throw new Error('The technical guide could not be loaded.')
    }

    return parseProjectJson(await response.text(), editorExtensions)
  }

  const fixture = examples.get(exampleId)

  return parseProjectJson(JSON.stringify(fixture ?? null), editorExtensions)
}

const panels =
  !opensGuide && exampleId === 'example-panels'
    ? { layers: 'Page layers', library: 'Components', reuse: false as const }
    : undefined

async function startEditor() {
  const initialProject = websitePreview ? undefined : await loadProject()

  if (!initialProject && !websitePreview) {
    throw new Error('This example could not be opened. Return to the documentation to try again.')
  }

  if (opensGuide) {
    document.title = 'Edit the technical guide · UI Builder'
  }

  createApp(App, {
    initialProject,
    storageScope: 'documentation',
    temporaryCanvas: true,
    websitePresentation: guideWebsitePresentation,
    panels,
    guideTarget: opensGuide ? undefined : guide?.target,
  }).mount('#app')
}

void startEditor().catch((error: unknown) => {
  const message = document.createElement('p')
  message.setAttribute('role', 'alert')
  message.textContent = error instanceof Error ? error.message : 'The Builder could not be opened.'
  document.querySelector('#app')?.append(message)
})
