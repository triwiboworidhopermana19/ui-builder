import assert from 'node:assert/strict'
import { test } from 'node:test'
import { getLayerDropTarget } from '@ui-builder/core/layerDrop'
import { moveLayoutNode } from '@ui-builder/core/layout'

function heading(id) {
  return { id, type: 'heading', props: { text: id } }
}

function container(id, children = []) {
  return { id, type: 'container', props: { text: id }, children }
}

test('leaf rows split at their midpoint and use indexes from the full layer tree', () => {
  const nodes = [heading('source'), heading('hidden-by-search'), heading('destination')]

  const before = getLayerDropTarget(nodes, 'source', 'destination', 0.49)
  const after = getLayerDropTarget(nodes, 'source', 'destination', 0.5)

  assert.deepEqual(before, {
    marker: { rowId: 'destination', placement: 'before' },
    target: { parentId: undefined, index: 2 },
  })

  assert.deepEqual(after, {
    marker: { rowId: 'destination', placement: 'after' },
    target: { parentId: undefined, index: 3 },
  })

  moveLayoutNode(nodes, 'source', before.target)

  assert.deepEqual(
    nodes.map(({ id }) => id),
    ['hidden-by-search', 'source', 'destination'],
  )
})

test('the middle third of a container row appends after its existing children', () => {
  const nodes = [heading('source'), heading('sibling'), container('group', [heading('child')])]

  for (const [fraction, placement, target] of [
    [0.25, 'before', { index: 2 }],
    [1 / 3, 'inside', { parentId: 'group', index: 1 }],
    [1 - 1 / 3, 'inside', { parentId: 'group', index: 1 }],
    [0.75, 'after', { index: 3 }],
  ]) {
    const drop = getLayerDropTarget(nodes, 'source', 'group', fraction)

    assert.deepEqual(drop.marker, { rowId: 'group', placement })
    assert.deepEqual(drop.target, { parentId: target.parentId, index: target.index })
  }

  const drop = getLayerDropTarget(nodes, 'source', 'group', 0.5)

  moveLayoutNode(nodes, 'source', drop.target)

  assert.deepEqual(
    nodes[1].children.map(({ id }) => id),
    ['child', 'source'],
  )
})

test('invalid drops and no-op moves produce no layer marker', () => {
  const reusable = {
    ...container('reusable', [heading('locked-child')]),
    reusableComponentId: 'component',
  }

  const nodes = [
    heading('source'),
    heading('sibling'),
    container('group', [container('nested')]),
    reusable,
  ]

  assert.equal(getLayerDropTarget(nodes, 'source', 'sibling', 0.1), undefined)

  assert.equal(getLayerDropTarget(nodes, 'group', 'nested', 0.5), undefined)

  assert.equal(getLayerDropTarget(nodes, 'source', 'reusable', 0.5), undefined)
  assert.equal(getLayerDropTarget(nodes, 'locked-child', 'source', 0.1), undefined)

  assert.equal(getLayerDropTarget(nodes, 'missing', 'group', 0.5), undefined)
  assert.equal(getLayerDropTarget(nodes, 'source', 'missing', 0.5), undefined)

  for (const fraction of [NaN, Infinity, -Infinity]) {
    assert.equal(getLayerDropTarget(nodes, 'source', 'group', fraction), undefined)
  }
})
