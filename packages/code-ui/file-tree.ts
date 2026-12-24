import type { CodeElement } from './code-element.ts'

type FileTreeEntry = {
  name: string
  path: string
  folder: boolean
  children: Map<string, FileTreeEntry>
}

export type FileTreeProps = {
  text: string
  caption?: string
  highlightPath?: string
  expanded?: boolean
}

type Attributes = Record<string, string | boolean>

export function normalizeFilePath(source: string) {
  const segments = source.trim().replaceAll('\\', '/').split('/').filter(Boolean)

  // Bound recursion when rendering deeply nested paths from a saved project.
  if (
    /[\r\n]/.test(source) ||
    segments.length > 32 ||
    segments.some((name) => name === '.' || name === '..')
  ) {
    return ''
  }

  return segments.join('/')
}

function addPath(root: Map<string, FileTreeEntry>, source: string) {
  const normalized = normalizeFilePath(source)
  if (!normalized) {
    return
  }

  const segments = normalized.split('/')
  let siblings = root
  let path = ''
  const endsInSlash = /[\\/]$/.test(source.trim())

  for (const [index, name] of segments.entries()) {
    path = path ? `${path}/${name}` : name
    const folder = index < segments.length - 1 || endsInSlash
    const entry: FileTreeEntry = siblings.get(name) ?? { name, path, folder, children: new Map() }

    entry.folder ||= folder
    siblings.set(name, entry)
    siblings = entry.children
  }
}

export function renderFileTree<Markup>(
  props: FileTreeProps,
  element: CodeElement<Markup>,
  selectable = false,
) {
  const root = new Map<string, FileTreeEntry>()
  const highlighted = normalizeFilePath(props.highlightPath ?? '')

  for (const line of props.text.split('\n')) {
    addPath(root, line)
  }

  function renderEntry(entry: FileTreeEntry): Markup {
    const row: Attributes = { class: 'ui-file-tree-row', title: entry.path }

    if (entry.path === highlighted) {
      row['aria-current'] = selectable ? 'true' : 'location'
    }

    const icon = element('span', {
      class: entry.folder ? 'ui-file-tree-folder' : 'ui-file-tree-file',
      'aria-hidden': 'true',
    })
    const label = element('span', { class: 'ui-file-tree-name' }, entry.name)
    if (entry.children.size) {
      const folder = element(
        'details',
        { open: props.expanded !== false || highlighted.startsWith(entry.path + '/') },
        element('summary', row, icon, label),
        renderList(entry.children),
      )

      return element('li', { 'data-file-path': entry.path }, folder)
    }

    const file =
      selectable && !entry.folder
        ? element(
            'button',
            { ...row, type: 'button', 'data-workspace-file': entry.path },
            icon,
            label,
          )
        : element('span', row, icon, label)

    return element('li', { 'data-file-path': entry.path }, file)
  }

  function renderList(entries: Map<string, FileTreeEntry>): Markup {
    return element(
      'ul',
      { class: 'ui-file-tree-list', role: 'list' },
      ...Array.from(entries.values(), renderEntry),
    )
  }

  return element(
    'figure',
    { class: 'ui-file-tree' },
    props.caption ? element('figcaption', {}, props.caption) : undefined,
    root.size
      ? renderList(root)
      : element('p', { class: 'ui-file-tree-empty' }, 'No paths to display.'),
  )
}
