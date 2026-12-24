import type { CodeElement } from './code-element.ts'
import { codeLines, findCodeLanguage } from './code-syntax.ts'

export type CodePanelProps = {
  text: string
  caption?: string
  language?: string
  wrap?: boolean
}

function renderLines<Markup>(lines: ReturnType<typeof codeLines>, element: CodeElement<Markup>) {
  const content: (Markup | string)[] = []

  for (const [index, line] of lines.entries()) {
    if (index > 0) {
      content.push('\n')
    }

    const parts = line.map(({ text, className }) =>
      className ? element('span', { class: className }, text) : text,
    )

    content.push(element('span', { 'data-code-line': String(index + 1) }, ...parts))
  }

  return content
}

export function renderCodePanel<Markup>(
  props: CodePanelProps,
  element: CodeElement<Markup>,
  toolbarAction?: Markup,
) {
  const language = findCodeLanguage(props.language)
  const source = props.text.replace(/\r\n?/g, '\n')

  // Preserve large snippets as text and bound the synchronous highlighting and DOM work.
  const lines = source.length <= 16_000 ? codeLines(source, language.value) : undefined
  const code = lines
    ? element('code', {}, ...renderLines(lines, element))
    : element('code', { class: 'ui-code-unformatted' }, source)
  const preAttributes = lines
    ? { tabindex: '0', style: `--code-gutter: ${String(lines.length).length + 3}ch` }
    : { tabindex: '0' }

  return element(
    'figure',
    { class: 'ui-code-panel', 'data-wrap': String(props.wrap === true) },
    element(
      'figcaption',
      { class: 'ui-code-toolbar' },
      element('span', { class: 'ui-code-caption' }, props.caption),
      element('span', { class: 'ui-code-language' }, language.label),
      toolbarAction,
    ),
    element('pre', preAttributes, code),
  )
}
