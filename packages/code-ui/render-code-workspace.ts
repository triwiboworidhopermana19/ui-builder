import type { CodeElement } from './code-element.ts'
import { normalizeFilePath, renderFileTree } from './file-tree.ts'
import { renderCodePanel } from './render-code-panel.ts'

export type CodeWorkspaceProps = {
  text: string
  caption?: string
  initialPath?: string
  wrap?: boolean
}

type WorkspaceFile = { path: string; text: string; language: string }

const languagesBySuffix: Readonly<Record<string, string>> = {
  ts: 'typescript',
  js: 'javascript',
  mjs: 'javascript',
  vue: 'markup',
  html: 'markup',
  css: 'css',
  json: 'json',
  sh: 'bash',
}

function readWorkspaceFile(value: unknown): WorkspaceFile | undefined {
  if (!value || typeof value !== 'object' || !('path' in value) || !('text' in value)) {
    return
  }

  const { path, text } = value
  if (typeof path !== 'string' || typeof text !== 'string' || /[\\/]$/.test(path.trim())) {
    return
  }

  const normalized = normalizeFilePath(path)
  if (!normalized) {
    return
  }

  const suffix = normalized.split('.').at(-1)?.toLowerCase() ?? ''
  const inferred = Object.hasOwn(languagesBySuffix, suffix) ? languagesBySuffix[suffix] : 'plain'
  const language =
    'language' in value && typeof value.language === 'string' ? value.language : inferred

  return { path: normalized, text, language }
}

function readWorkspaceFiles(source: string) {
  let entries: unknown

  try {
    entries = JSON.parse(source)
  } catch {
    return []
  }

  if (!Array.isArray(entries) || entries.length > 32) {
    return []
  }

  const files = new Map<string, WorkspaceFile>()

  for (const entry of entries) {
    const file = readWorkspaceFile(entry)
    if (!file || files.has(file.path)) {
      return []
    }

    files.set(file.path, file)
  }

  const paths = [...files.keys()]
  if (paths.some((path) => paths.some((other) => other.startsWith(path + '/')))) {
    return []
  }

  return [...files.values()]
}

export function renderCodeWorkspace<Markup>(
  props: CodeWorkspaceProps,
  element: CodeElement<Markup>,
) {
  const files = readWorkspaceFiles(props.text)
  const initial = normalizeFilePath(props.initialPath ?? '')
  const selected = files.find(({ path }) => path === initial) ?? files[0]
  const caption = props.caption || 'Project files'
  const heading = element('figcaption', { class: 'ui-code-workspace-heading' }, caption)

  if (!selected) {
    return element(
      'figure',
      { class: 'ui-code-workspace' },
      heading,
      element(
        'p',
        { class: 'ui-code-workspace-empty' },
        'Add files with a path and code in Properties.',
      ),
    )
  }

  const tree = renderFileTree(
    {
      text: files.map(({ path }) => path).join('\n'),
      highlightPath: selected.path,
    },
    element,
    true,
  )

  const treeToggle = element(
    'button',
    {
      class: 'ui-code-workspace-tree-toggle',
      type: 'button',
      hidden: true,
      'aria-expanded': 'true',
      'data-workspace-tree-toggle': '',
    },
    'Files',
  )

  const panels = files.map(({ path, text, language }) => {
    const copy = element('button', { type: 'button', 'data-workspace-copy': '' }, 'Copy code')
    const panel = renderCodePanel(
      { text, caption: path, language, wrap: props.wrap },
      element,
      copy,
    )

    return element('div', { 'data-workspace-panel': path, hidden: path !== selected.path }, panel)
  })

  return element(
    'figure',
    { class: 'ui-code-workspace' },
    heading,
    element(
      'div',
      { class: 'ui-code-workspace-panes' },
      treeToggle,
      element('nav', { class: 'ui-code-workspace-tree', 'aria-label': 'Files' }, tree),
      element('div', { class: 'ui-code-workspace-code' }, ...panels),
    ),
  )
}
