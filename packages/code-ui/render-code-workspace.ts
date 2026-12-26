import type { CodeElement } from './code-element.ts'
import { normalizeFilePath, renderFileTree } from './file-tree.ts'
import { renderCodePanel } from './render-code-panel.ts'
import { readWorkspaceFiles } from './workspace-files.ts'

export type CodeWorkspaceProps = {
  text: string
  caption?: string
  initialPath?: string
  wrap?: boolean
}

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

export function renderCodeWorkspace<Markup>(
  props: CodeWorkspaceProps,
  element: CodeElement<Markup>,
) {
  const files = readWorkspaceFiles(props.text) ?? []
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
        'Use Edit files in Properties to add a file.',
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
    const suffix = path.split('.').at(-1)?.toLowerCase() ?? ''
    const inferred = Object.hasOwn(languagesBySuffix, suffix) ? languagesBySuffix[suffix] : 'plain'
    const copy = element('button', { type: 'button', 'data-workspace-copy': '' }, 'Copy code')
    const panel = renderCodePanel(
      { text, caption: path, language: language ?? inferred, wrap: props.wrap },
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
