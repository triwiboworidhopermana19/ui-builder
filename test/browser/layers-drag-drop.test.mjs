import { expect, test } from '../helpers/browser-coverage.mjs'
import { createProject } from '@ui-builder/project-preset'
import { importProject } from '../helpers/project-files.mjs'

function textLayer(id, name) {
  return { id, name, type: 'text', props: { text: name } }
}

test('dropping a layer inside a collapsed group expands it and Undo restores the order', async ({
  page,
}) => {
  const project = createProject({
    version: 1,
    nodes: [
      textLayer('intro', 'Intro text'),
      {
        id: 'details',
        name: 'Details group',
        type: 'container',
        props: { text: '', layout: 'column' },
        children: [textLayer('details-text', 'Details text')],
      },
      textLayer('closing-note', 'Closing note'),
    ],
  })

  await page.goto('/')
  await importProject(page, project, 'layers-playground.json')
  await page.getByRole('button', { name: 'Layers', exact: true }).click()

  const layers = page.getByRole('region', { name: 'Layers', exact: true })
  const rootLayers = layers.locator('ol').first().locator(':scope > li[data-layer-id]')
  const rootOrder = () => rootLayers.evaluateAll((rows) => rows.map((row) => row.dataset.layerId))
  const originalOrder = ['intro', 'details', 'closing-note']

  await expect.poll(rootOrder).toEqual(originalOrder)

  const group = layers.locator('[data-layer-id="details"]')
  await group.getByRole('button', { name: 'Collapse Details group' }).click()

  await expect(group.getByRole('button', { name: 'Expand Details group' })).toHaveAttribute(
    'aria-expanded',
    'false',
  )
  await expect(group.locator('[data-layer-id="details-text"]')).toHaveCount(0)

  const target = group.locator('[data-layer-row="details"]')
  const bounds = await target.boundingBox()

  if (!bounds) {
    throw new Error('The Details group row is not visible.')
  }

  await layers.locator('[data-layer-grip="closing-note"]').dragTo(target, {
    targetPosition: { x: bounds.width / 2, y: bounds.height / 2 },
  })

  await expect(group.getByRole('button', { name: 'Collapse Details group' })).toHaveAttribute(
    'aria-expanded',
    'true',
  )

  const children = group.locator('ol > li[data-layer-id]')

  await expect(children).toHaveCount(2)
  await expect(children.first()).toHaveAttribute('data-layer-id', 'details-text')
  await expect(children.last()).toHaveAttribute('data-layer-id', 'closing-note')
  await expect.poll(rootOrder).toEqual(['intro', 'details'])

  await page.getByRole('button', { name: 'Undo', exact: true }).click()

  await expect(group.locator('[data-layer-id="closing-note"]')).toHaveCount(0)
  await expect.poll(rootOrder).toEqual(originalOrder)
})
