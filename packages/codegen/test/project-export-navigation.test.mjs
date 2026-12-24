import assert from 'node:assert/strict'
import { test } from 'node:test'
import { createProject } from '@ui-builder/core'
import { exportAdapterApiVersion, exportProject } from '@ui-builder/codegen'

test('project export reports broken populated navigation with its page and layer names', async () => {
  const project = createProject()

  project.pages[0].nodes.push(
    {
      id: 'broken-link',
      name: 'Campaign link',
      type: 'button',
      props: { text: 'Browse', action: { kind: 'page', target: 'missing-page' } },
    },
    {
      id: 'draft-link',
      type: 'button',
      props: { text: 'Draft', action: { kind: 'page', target: '' } },
    },
  )

  const notices = [
    {
      page: 'Home',
      layer: 'Campaign link',
      message: 'This button has no valid destination page.',
    },
  ]

  const result = await exportProject(project, {
    id: 'project-export',
    apiVersion: exportAdapterApiVersion,
    label: 'Project export test',
    detail: 'Inspects navigation notices',
    generate(input) {
      assert.deepEqual(input.notices, notices)

      return { files: { 'index.html': '<!doctype html>' } }
    },
  })

  assert.deepEqual(result.notices, notices)
})
