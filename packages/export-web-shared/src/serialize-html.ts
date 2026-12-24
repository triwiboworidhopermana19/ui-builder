import { attributes, escapeText, voidTags, type MarkupNode } from './markup.ts'

// Keep mixed content tight so whitespace around inline controls and text stays the same.
const blockTags = new Set([
  'main',
  'section',
  'article',
  'header',
  'footer',
  'div',
  'table',
  'thead',
  'tbody',
  'tr',
])

const blockChildren = new Set([
  ...blockTags,
  'h1',
  'h2',
  'h3',
  'h4',
  'h5',
  'h6',
  'p',
  'form',
  'ul',
  'ol',
  'nav',
  'aside',
  'figure',
  'hr',
  'td',
  'th',
])

export function html(node: MarkupNode, indent = ''): string {
  if (typeof node === 'string') {
    return escapeText(node)
  }

  const start = `<${node.tag}${attributes(node.attrs)}>`

  if (voidTags.has(node.tag)) {
    return start
  }

  const indentChildren =
    blockTags.has(node.tag) &&
    node.children.length > 0 &&
    node.children.every((child) => typeof child !== 'string' && blockChildren.has(child.tag))

  if (!indentChildren) {
    const children = node.children.map((child) => html(child, indent)).join('')

    return `${start}${children}</${node.tag}>`
  }

  const nested = indent + '  '
  const children = node.children.map((child) => nested + html(child, nested)).join('\n')

  return `${start}\n${children}\n${indent}</${node.tag}>`
}
