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

// The shipped Lucide sprite uses flat, self-closing geometry. Export only those shapes.
export function readIconShapes(sprite: string): Map<string, ElementNode[]> {
  const icons = new Map<string, ElementNode[]>()

  for (const [, name, body] of sprite.matchAll(
    /<symbol id="([a-z0-9-]+)"[^>]*>([\s\S]*?)<\/symbol>/g,
  )) {
    const shapes = [
      ...body.matchAll(/<(path|circle|rect|line|ellipse|polyline)\s+([^<>]*?)\/>/g),
    ].map(([, tag, attributes]) =>
      element(
        tag,
        Object.fromEntries(
          [...attributes.matchAll(/([a-z][a-z0-9]*)="([^"]*)"/g)]
            .filter(([, key, value]) =>
              geometry.has(key)
                ? /^[a-z0-9.,+\-\s]+$/i.test(value)
                : key === 'fill' && ['none', 'currentColor'].includes(value),
            )
            .map(([, key, value]) => [key, value]),
        ),
      ),
    )

    if (shapes.length) {
      icons.set(name, shapes)
    }
  }

  return icons
}
