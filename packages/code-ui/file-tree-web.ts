import type { WebExtensionComponent } from '@ui-builder/export-web-shared'
import { renderFileTree } from './file-tree.ts'

const styles = `
.ui-file-tree {
  min-width: 0;
  margin: 0;
  border: 1px solid var(--edge, #dbe2ee);
  border-radius: 0.75rem;
  background: var(--code-surface, #f3f5fa);
  color: var(--ink, #172033);
}

.ui-file-tree figcaption {
  padding: 0.65rem 1rem;
  border-bottom: 1px solid var(--edge, #dbe2ee);
  border-radius: 0.75rem 0.75rem 0 0;
  background: var(--docs-card, transparent);
  font-size: 0.875rem;
  font-weight: 650;
}

.ui-file-tree-list {
  margin: 0;
  padding: 0;
  list-style: none;
}

.ui-file-tree > .ui-file-tree-list,
.ui-file-tree-empty {
  margin: 0;
  padding: 0.55rem 0.65rem;
}

.ui-file-tree > .ui-file-tree-list {
  overflow-x: auto;
}

.ui-file-tree details > .ui-file-tree-list {
  margin-inline-start: 0.91rem;
  padding-inline-start: clamp(0.125rem, 0.8vw, 0.35rem);
  border-inline-start: 1px solid var(--edge, #dbe2ee);
}

.ui-file-tree-row {
  display: flex;
  min-height: 2rem;
  align-items: center;
  gap: 0.55rem;
  padding: 0.3rem 0.5rem;
  border-radius: 0.35rem;
  font: 0.875rem/1.4 var(--code-font, ui-monospace, monospace);
  font-variant-ligatures: none;
}

.ui-file-tree-name {
  min-width: 0;
  overflow-wrap: anywhere;
}

.ui-file-tree summary {
  cursor: pointer;
  list-style: none;
  font-weight: 600;
}

.ui-file-tree summary::-webkit-details-marker {
  display: none;
}

.ui-file-tree-row::before {
  content: '';
  width: 0.42rem;
  height: 0.42rem;
  flex: none;
  margin-inline: 0.16rem;
}

.ui-file-tree summary::before {
  border: solid var(--muted, #546078);
  border-width: 1.5px 1.5px 0 0;
  transform: rotate(45deg);
}

.ui-file-tree details[open] > summary::before {
  transform: rotate(135deg);
}

.ui-file-tree summary:hover {
  background: color-mix(in srgb, var(--accent, #5043bd) 8%, transparent);
}

.ui-file-tree summary:focus-visible {
  outline: 2px solid var(--accent, #5043bd);
  outline-offset: -2px;
}

.ui-file-tree-row[aria-current='location'] {
  background: color-mix(in srgb, var(--accent, #5043bd) 14%, transparent);
  color: var(--accent, #5043bd);
  font-weight: 650;
}

.ui-file-tree-folder,
.ui-file-tree-file {
  flex: none;
  border: 1.5px solid currentColor;
  border-radius: 0.15rem;
}

.ui-file-tree-folder {
  position: relative;
  width: 0.91rem;
  height: 0.63rem;
  margin-top: 0.14rem;
  color: var(--accent, #5043bd);
}

.ui-file-tree-folder::before {
  position: absolute;
  bottom: 100%;
  left: -1.5px;
  width: 0.42rem;
  height: 0.24rem;
  border: 1.5px solid currentColor;
  border-bottom: 0;
  border-radius: 0.14rem 0.14rem 0 0;
  content: '';
}

.ui-file-tree-file {
  width: 0.71rem;
  height: 0.87rem;
  margin-inline: 0.1rem;
  color: var(--muted, #546078);
}

@media (pointer: coarse) {
  .ui-file-tree summary {
    min-height: 2.75rem;
  }
}
`

export const fileTreeWeb: WebExtensionComponent = {
  styles,
  render({ props, element }) {
    return renderFileTree(
      {
        text: props.text,
        caption: typeof props.caption === 'string' ? props.caption : undefined,
        highlightPath: typeof props.highlightPath === 'string' ? props.highlightPath : undefined,
        expanded: props.expanded !== false,
      },
      element,
    )
  },
}
