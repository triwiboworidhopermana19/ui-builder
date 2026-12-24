import assert from 'node:assert/strict'
import { test } from 'node:test'
import { getCanvasDropIndex } from '../canvas-drop-index.ts'

function rectangle(left, top, width, height) {
  return { left, top, width, height, bottom: top + height }
}

test('canvas rows and columns insert at the visible midpoint of each layer', () => {
  const layers = [rectangle(10, 10, 60, 40), rectangle(90, 70, 60, 40)]

  assert.equal(getCanvasDropIndex(layers, 'vertical', { clientX: 100, clientY: 29 }), 0)
  assert.equal(getCanvasDropIndex(layers, 'vertical', { clientX: 100, clientY: 30 }), 1)
  assert.equal(getCanvasDropIndex(layers, 'vertical', { clientX: 100, clientY: 110 }), 2)

  assert.equal(getCanvasDropIndex(layers, 'horizontal', { clientX: 39, clientY: 100 }), 0)
  assert.equal(getCanvasDropIndex(layers, 'horizontal', { clientX: 40, clientY: 100 }), 1)
  assert.equal(getCanvasDropIndex(layers, 'horizontal', { clientX: 150, clientY: 100 }), 2)

  const hidden = rectangle(0, 0, 0, 0)

  assert.equal(getCanvasDropIndex([hidden, ...layers], 'vertical', { clientX: 20, clientY: -1 }), 1)
})

test('canvas grids use the pointer row and append below a partial final row', () => {
  const grid = [rectangle(0, 10, 50, 35), rectangle(60, 10, 50, 45), rectangle(0, 70, 50, 40)]

  assert.equal(getCanvasDropIndex(grid, 'grid', { clientX: 61, clientY: 0 }), 1)
  assert.equal(getCanvasDropIndex(grid, 'grid', { clientX: 100, clientY: 65 }), 2)
  assert.equal(getCanvasDropIndex(grid, 'grid', { clientX: 5, clientY: 75 }), 2)
  assert.equal(getCanvasDropIndex(grid, 'grid', { clientX: 5, clientY: 111 }), 3)

  assert.equal(getCanvasDropIndex([], 'grid', { clientX: 5, clientY: 111 }), 0)
})

test('a single visible carousel slide uses its position in the full layer list', () => {
  const slide = [rectangle(0, 10, 300, 40)]

  assert.equal(getCanvasDropIndex(slide, 'vertical', { clientX: 0, clientY: 29 }, 3), 3)
  assert.equal(getCanvasDropIndex(slide, 'vertical', { clientX: 0, clientY: 30 }, 3), 4)
})
