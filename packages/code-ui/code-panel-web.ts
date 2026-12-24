import type { WebExtensionComponent } from '@ui-builder/export-web-shared'
import { renderCodePanel } from './render-code-panel.ts'

const styles = `
.ui-code-panel {
  min-width: 0;
  margin: 0;
  overflow: hidden;
  border: 1px solid var(--edge, #dbe2ee);
  border-radius: 0.75rem;
  background: var(--code-surface, #f3f5fa);
  color: var(--ink, #172033);
}

.ui-code-panel .ui-code-toolbar {
  display: flex;
  min-width: 0;
  align-items: center;
  gap: 0.5rem;
  padding: 0.55rem 0.75rem 0.55rem 1rem;
  border-bottom: 1px solid var(--edge, #dbe2ee);
  background: var(--docs-card, transparent);
  font-size: 0.875rem;
}

.ui-code-caption {
  min-width: 0;
  flex: 1;
  overflow-wrap: anywhere;
  font-weight: 650;
}

.ui-code-language {
  flex: none;
  color: var(--muted, #536078);
  font-size: 0.75rem;
  font-weight: 550;
  white-space: nowrap;
}

.ui-code-panel pre {
  margin: 0;
  overflow-x: auto;
  padding-block: 0.75rem;
  font: 0.875rem/1.65 var(--code-font, ui-monospace, SFMono-Regular, Consolas, monospace);
  font-variant-ligatures: none;
  tab-size: 2;
}

.ui-code-panel pre:focus-visible {
  outline: 2px solid var(--accent, #5043bd);
  outline-offset: -2px;
}

.ui-code-panel pre > code {
  display: block;
  width: max-content;
  min-width: 100%;
  font: inherit;
  white-space: normal;
}

.ui-code-panel pre > .ui-code-unformatted {
  padding-inline: 1rem;
  white-space: pre;
}

.ui-code-panel [data-code-line] {
  position: relative;
  display: block;
  min-height: 1lh;
  padding-inline: calc(var(--code-gutter) + 0.65rem) 1rem;
  white-space: pre;
}

.ui-code-panel [data-code-line]::before {
  box-sizing: border-box;
  position: absolute;
  inset-block: 0;
  inset-inline-start: 0;
  width: var(--code-gutter);
  padding-inline-end: 0.65rem;
  border-inline-end: 1px solid var(--edge, #dbe2ee);
  color: var(--muted, #536078);
  text-align: end;
  font-variant-numeric: tabular-nums;
  content: attr(data-code-line) / '';
  user-select: none;
}

.ui-code-panel[data-wrap='true'] pre > code {
  width: 100%;
}

.ui-code-panel[data-wrap='true'] :is([data-code-line], pre > .ui-code-unformatted) {
  overflow-wrap: anywhere;
  white-space: pre-wrap;
}

.ui-code-panel .token:is(.keyword, .important, .atrule) {
  color: light-dark(#76258e, #d7adff);
}

.ui-code-panel .token:is(.tag, .function, .class-name, .builtin, .selector) {
  color: light-dark(#2852a3, #92bfff);
}

.ui-code-panel .token:is(.string, .char, .attr-value, .inserted) {
  color: light-dark(#16664a, #88d8b3);
}

.ui-code-panel .token:is(.number, .boolean, .constant, .variable, .property, .attr-name) {
  color: light-dark(#86430d, #f1ba83);
}

.ui-code-panel .token:is(.comment, .prolog, .punctuation, .operator) {
  color: light-dark(#536178, #a7b2cc);
}
`

export const codePanelWeb: WebExtensionComponent = {
  styles,
  render({ props, element }) {
    return renderCodePanel(
      {
        text: props.text,
        caption: typeof props.caption === 'string' ? props.caption : undefined,
        language: typeof props.language === 'string' ? props.language : undefined,
        wrap: props.wrap === true,
      },
      element,
    )
  },
}
