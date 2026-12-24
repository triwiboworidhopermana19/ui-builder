import assert from 'node:assert/strict'
import { test } from 'node:test'
import { createBlockNode } from '@ui-builder/core/library'
import { landingTemplates } from '@ui-builder/landing-pages'
import { testimonialCarousel, testimonialGrid } from '@ui-builder/landing-pages/testimonials'

test('marketing and testimonial templates instantiate with the basic component registry', () => {
  let nextId = 0
  for (const template of [
    ...Object.values(landingTemplates),
    testimonialGrid,
    testimonialCarousel,
  ]) {
    const block = createBlockNode(template.root, () => `marketing-${++nextId}`)
    assert.ok(block, template.label)
    assert.equal(block.type, 'container', template.label)
    assert.ok(block.children.length, template.label)
  }
})
