import assert from 'node:assert/strict'
import test from 'node:test'
import { createProject, parseProjectJson, serializeProject } from '@ui-builder/core'
import { readButtonAction } from '@ui-builder/core/pageActions'

test('Core round-trips a basic project and validates a page action', () => {
  const project = createProject({
    version: 1,
    nodes: [{ id: 'heading', type: 'heading', props: { text: 'Start here' } }],
  })

  const restored = parseProjectJson(serializeProject(project))

  assert.equal(restored.pages[0].nodes[0].props.text, 'Start here')

  assert.deepEqual(readButtonAction({ kind: 'page', target: 'home' }), {
    kind: 'page',
    target: 'home',
  })
})
