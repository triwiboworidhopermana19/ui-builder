import type { WebExtensionComponent } from '@ui-builder/export-web-shared'
import { codePanelWeb } from './code-panel-web.ts'
import { fileTreeWeb } from './file-tree-web.ts'
import { mountCodeWorkspace } from './code-workspace-runtime.js'
import { renderCodeWorkspace } from './render-code-workspace.ts'

const workspaceStyles = `
.ui-code-workspace {
  container: code-workspace / inline-size;
  min-width: 0;
  margin: 0;
  overflow: hidden;
  border: 1px solid var(--edge, #dbe2ee);
  border-radius: 0.75rem;
  background: var(--code-surface, #f3f5fa);
  color: var(--ink, #172033);
}

.ui-code-workspace-heading {
  padding: 0.65rem 1rem;
  border-bottom: 1px solid var(--edge, #dbe2ee);
  background: var(--docs-card, transparent);
  font-size: 0.875rem;
  font-weight: 650;
}

.ui-code-workspace-empty {
  margin: 0;
  padding: 0.75rem 1rem;
}

.ui-code-workspace-panes {
  display: grid;
  grid-template-columns: clamp(14rem, 28%, 19rem) minmax(0, 1fr);
}

.ui-code-workspace-tree-toggle {
  display: none;
}

.ui-code-workspace-tree {
  min-width: 0;
  border-inline-end: 1px solid var(--edge, #dbe2ee);
  background: light-dark(#edf0f7, #151a2c);
}

.ui-code-workspace :is(.ui-file-tree, .ui-code-panel) {
  border: 0;
  border-radius: 0;
}

.ui-code-workspace .ui-file-tree {
  background: transparent;
}

.ui-code-workspace-tree details > .ui-file-tree-list {
  margin-inline-start: 0.6rem;
  padding-inline-start: 0.25rem;
}

.ui-code-workspace-tree .ui-file-tree-row {
  gap: 0.4rem;
  font-size: 0.8125rem;
}

.ui-code-workspace-tree .ui-file-tree-name {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.ui-code-workspace-code {
  min-width: 0;
}

.ui-code-workspace [data-workspace-panel][hidden] {
  display: none;
}

.ui-code-workspace [data-workspace-file] {
  width: 100%;
  border: 0;
  background: transparent;
  color: inherit;
  text-align: start;
  cursor: pointer;
}

.ui-code-workspace [data-workspace-file]::before {
  display: none;
}

.ui-code-workspace [data-workspace-file][aria-current='true'] {
  background: color-mix(in srgb, var(--accent, #5043bd) 14%, transparent);
  color: var(--accent, #5043bd);
  font-weight: 650;
}

.ui-code-workspace [data-workspace-file]:hover {
  background: color-mix(in srgb, var(--accent, #5043bd) 10%, transparent);
}

.ui-code-workspace button:focus-visible {
  outline: 2px solid var(--accent, #5043bd);
  outline-offset: -2px;
}

.ui-code-workspace [data-workspace-copy] {
  min-height: 2rem;
  flex: none;
  padding-inline: 0.5rem;
  border: 0;
  border-radius: 0.375rem;
  background: var(--docs-panel, #e8ebf4);
  color: var(--muted, #536078);
  font-size: 0.8125rem;
  font-weight: 550;
  cursor: pointer;
}

.ui-code-workspace [data-workspace-copy]:hover {
  color: var(--accent, #5043bd);
}

@container code-workspace (width < 40rem) {
  .ui-code-workspace-panes {
    grid-template-columns: minmax(0, 1fr);
  }

  .ui-code-workspace-tree-toggle:not([hidden]) {
    display: flex;
    align-items: center;
    justify-content: space-between;
    min-height: 2.75rem;
    padding: 0.5rem 1rem;
    border: 0;
    border-block-end: 1px solid var(--edge, #dbe2ee);
    background: light-dark(#edf0f7, #151a2c);
    color: inherit;
    font: inherit;
    font-size: 0.875rem;
    font-weight: 650;
    cursor: pointer;
  }

  .ui-code-workspace-tree-toggle::after {
    width: 0.45rem;
    height: 0.45rem;
    border-inline-end: 1.5px solid currentColor;
    border-block-end: 1.5px solid currentColor;
    transform: rotate(45deg);
    content: '';
  }

  .ui-code-workspace-tree-toggle[aria-expanded='true']::after {
    transform: rotate(-135deg);
  }

  .ui-code-workspace-tree-toggle[aria-expanded='false'] + .ui-code-workspace-tree {
    display: none;
  }

  .ui-code-workspace-tree {
    border-inline-end: 0;
    border-bottom: 1px solid var(--edge, #dbe2ee);
  }
}
`

const browserMount = mountCodeWorkspace.toString()

export const codeWorkspaceWeb: WebExtensionComponent = {
  styles: [fileTreeWeb.styles, codePanelWeb.styles, workspaceStyles].join('\n'),
  runtime: {
    html: browserMount,
    vue: `import type { RuntimeContext } from '../../extensions'\n\nconst mount: (context: RuntimeContext) => void = ${browserMount}\n\nexport default mount\n`,
  },
  render({ props, element }) {
    return renderCodeWorkspace(
      {
        text: props.text,
        caption: typeof props.caption === 'string' ? props.caption : undefined,
        initialPath: typeof props.initialPath === 'string' ? props.initialPath : undefined,
        wrap: props.wrap === true,
      },
      element,
    )
  },
}
