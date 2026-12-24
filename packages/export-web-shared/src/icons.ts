import { type ElementNode, element } from './markup.ts'

const geometry = new Set([
  'd',
  'cx',
  'cy',
  'r',
  'rx',
  'ry',
  'x',
  'y',
  'width',
  'height',
  'x1',
  'x2',
  'y1',
  'y2',
  'points',
])

const selfClosingShape = /<(path|circle|rect|line|ellipse|polyline)\s([^<>]*)\/>/g
const attributeToken = /([a-z][a-z0-9]*)(?:="([^"]*)")?/g

function readShapeAttributes(source: string): Record<string, string> {
  const attributes: Record<string, string> = {}

  // Consume bare names in one match to avoid rescanning malformed tokens.
  for (const [, key, value] of source.matchAll(attributeToken)) {
    if (value === undefined) {
      continue
    }

    const allowed = geometry.has(key)
      ? /^[a-z0-9.,+\-\s]+$/i.test(value)
      : key === 'fill' && ['none', 'currentColor'].includes(value)

    if (allowed) {
      attributes[key] = value
    }
  }

  return attributes
}

// The shipped Lucide sprite uses flat, self-closing geometry. Export only those shapes.
export function readIconShapes(sprite: string): Map<string, ElementNode[]> {
  const icons = new Map<string, ElementNode[]>()

  for (const [, name, body] of sprite.matchAll(
    /<symbol id="([a-z0-9-]+)"[^>]*>([\s\S]*?)<\/symbol>/g,
  )) {
    const shapes = [...body.matchAll(selfClosingShape)].map(([, tag, attributes]) =>
      element(tag, readShapeAttributes(attributes)),
    )

    if (shapes.length) {
      icons.set(name, shapes)
    }
  }

  return icons
}
