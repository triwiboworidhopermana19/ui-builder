import type { LayoutNode } from '@ui-builder/core/layout'
import { componentRegistry } from '../component-registry'

interface TextRange {
  start: number
  end: number
}

function layerText(node: LayoutNode) {
  const typeLabel = componentRegistry[node.type].label
  const title = node.type === 'code/workspace' ? node.props.caption : node.props.text
  const name = node.name || (typeof title === 'string' && title.trim()) || typeLabel

  return [name, name === typeLabel ? '' : typeLabel] as const
}

export function layerTitle(node: LayoutNode) {
  return layerText(node)[0]
}

export function layerIsExpanded(
  node: LayoutNode,
  expansion: ReadonlyMap<string, boolean>,
  shared?: boolean,
) {
  if (node.type !== 'container' || !node.children.length) {
    return false
  }

  return (
    expansion.get(node.id) ??
    (!shared &&
      !node.reusableComponentId &&
      node.props.landmark !== 'section' &&
      !['catalog', 'carousel'].includes(node.props.layout) &&
      node.children.length <= 4)
  )
}

export function normalizeLayerSearch(query: string) {
  return query.trim().toLowerCase()
}

function originalRanges(text: string) {
  const ranges: TextRange[] = []
  let start = 0

  for (const character of text) {
    const end = start + character.length
    const range = { start, end }
    const foldedLength = character.toLowerCase().length

    for (let i = 0; i < foldedLength; i++) {
      ranges.push(range)
    }

    start = end
  }

  return ranges
}

function findHighlights(text: string, needle: string): TextRange[] {
  if (!needle) {
    return []
  }

  const lower = text.toLowerCase()
  // Lowercasing can expand one character into multiple code units, such as İ into i and a dot.
  const source = lower.length === text.length ? undefined : originalRanges(text)
  const matches: TextRange[] = []
  let start = lower.indexOf(needle)

  while (start !== -1) {
    const end = start + needle.length
    matches.push({ start: source?.[start]?.start ?? start, end: source?.[end - 1]?.end ?? end })
    start = lower.indexOf(needle, end)
  }

  return matches
}

function splitLine(text: string, offset: number, matches: TextRange[]) {
  const parts: { text: string; match: boolean }[] = []
  let cursor = 0

  for (const range of matches) {
    const start = Math.max(cursor, range.start - offset)
    const end = Math.min(text.length, range.end - offset)

    if (start >= end) {
      continue
    }

    if (cursor < start) {
      parts.push({ text: text.slice(cursor, start), match: false })
    }

    parts.push({ text: text.slice(start, end), match: true })
    cursor = end
  }

  if (cursor < text.length) {
    parts.push({ text: text.slice(cursor), match: false })
  }

  return parts
}

export function layerLabelLines(node: LayoutNode, needle: string) {
  const [name, detail] = layerText(node)
  const highlights = findHighlights(`${name} ${detail}`, needle)
  const lines = [splitLine(name, 0, highlights)]

  if (detail) {
    lines.push(splitLine(detail, name.length + 1, highlights))
  }

  return lines
}

export function filterLayers(nodes: LayoutNode[], needle: string): LayoutNode[] {
  if (!needle) {
    return nodes
  }

  function filterBranch(branch: LayoutNode[]): LayoutNode[] {
    const results: LayoutNode[] = []

    for (const node of branch) {
      const [name, type] = layerText(node)

      const matches = [`${name} ${type}`, `${type} ${name}`, node.props.text].some((label) =>
        label.toLowerCase().includes(needle),
      )
      if (node.type === 'container') {
        const children = filterBranch(node.children)

        if (matches || children.length) {
          results.push({ ...node, children })
        }
      } else if (matches) {
        results.push(node)
      }
    }

    return results
  }

  return filterBranch(nodes)
}
