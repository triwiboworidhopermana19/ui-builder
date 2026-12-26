import { createApp, h, shallowRef } from 'vue'
import { findLayoutNode } from '@ui-builder/core/layout'
import { parseProjectJson } from '@ui-builder/project-preset'
import App from '../../../src/App.vue'
import { editorExtensions } from '../../../src/features/editor/builder-extensions'
import type { EditorGuideState } from '../../../src/features/editor/editor-guide'
import { viewportDevices } from '../../../src/features/editor/canvas/viewport-devices'
import { editorGuideLinks } from '../guide-links'
import { examples, introEditedHeading } from '../playground-examples'
import { guideWebsitePresentation } from './guide-presentation'

const params = new URLSearchParams(location.search)
const exampleId = params.get('example') ?? 'example-editor'
const guideLinks = editorGuideLinks(exampleId)
const guideTarget = shallowRef(resolveGuideTarget(params.get('focus'), !params.has('walkthrough')))
const opensGuide = params.get('project') === 'technical-docs'
const websitePreview = window.parent !== window && params.has('website-preview')
const device = viewportDevices.find(({ label }) => label === params.get('viewport'))
const width = Number(params.get('width'))
const initialViewport = device && {
  ...device,
  width: Number.isInteger(width) && width >= 240 && width <= 2400 ? width : device.width,
}

function resolveGuideTarget(focus: string | null, showInstruction: boolean) {
  const target = guideLinks.find(({ id }) => id === focus)?.target

  return target && { ...target, instruction: showInstruction ? target.instruction : undefined }
}

function reportIntroProgress({ project, pageId, selectedNode, previewPageId }: EditorGuideState) {
  const home = project.pages.find(({ id }) => id === 'home')
  const heading = findLayoutNode(home?.nodes ?? [], 'title')?.node
  const about = project.pages.find(({ name }) => name === 'About')
  const onHome = pageId === home?.id
  const hasButton = onHome && selectedNode?.type === 'button'
  const action = hasButton ? selectedNode.props.action : undefined
  const ready = {
    'sample-heading': heading?.type === 'heading' && heading.props.text === introEditedHeading,
    'add-page': Boolean(about),
    'page-select': onHome,
    'button-element': hasButton,
    'new-button-action': action?.kind === 'page',
    'new-button-destination': Boolean(
      about && action?.kind === 'page' && action.target === about.id,
    ),
    'website-preview': Boolean(about && previewPageId === about.id),
  }
  const completed = Object.entries(ready)
    .filter(([, complete]) => complete)
    .map(([step]) => step)

  window.parent.postMessage({ type: 'documentation-guide-progress', completed }, location.origin)
}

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

if (window.parent !== window && !opensGuide && !websitePreview) {
  window.addEventListener('message', (event) => {
    if (
      event.origin !== location.origin ||
      event.source !== window.parent ||
      event.data?.type !== 'documentation-guide-focus' ||
      typeof event.data.focus !== 'string'
    ) {
      return
    }

    const target = resolveGuideTarget(event.data.focus, event.data.showInstruction !== false)

    if (target) {
      guideTarget.value = target
    }
  })
}

async function startEditor() {
  const initialProject = websitePreview ? undefined : await loadProject()

  if (!initialProject && !websitePreview) {
    throw new Error('This example could not be opened. Return to the documentation to try again.')
  }

  if (opensGuide) {
    document.title = 'Edit the technical guide · UI Builder'
  }

  createApp({
    render: () =>
      h(App, {
        initialProject,
        initialPageId: params.get('page') ?? undefined,
        initialViewport,
        storageScope: 'documentation',
        temporaryCanvas: true,
        websitePresentation: guideWebsitePresentation,
        panels,
        guideTarget: opensGuide ? undefined : guideTarget.value,
        reportGuideState:
          !opensGuide && exampleId === 'example-intro' && window.parent !== window
            ? reportIntroProgress
            : undefined,
      }),
  }).mount('#app')
}

void startEditor().catch((error: unknown) => {
  const message = document.createElement('p')
  message.setAttribute('role', 'alert')
  message.textContent = error instanceof Error ? error.message : 'The Builder could not be opened.'
  document.querySelector('#app')?.append(message)
})
