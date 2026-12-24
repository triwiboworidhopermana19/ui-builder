---
name: ui-builder-code-ui
description: Maintain the Code panel, File tree, Code workspace, and their shared web rendering.
---

# Maintain Code UI

- Keep authored code as plain text. Render syntax tokens as text and spans through the shared markup, and keep line numbers out of copied code.
- Keep the saved component key `code/panel` and its field meanings stable.
- Keep `code/file-tree` paths as authored display text. Render the same tree with the Vue and web element helpers and use native details for folder disclosure.
- Keep `code/workspace` files as project data with `path`, `text`, and optional `language` fields. Use the shared tree and code markup and scope file selection and copying to one workspace instance.
- Keep the definition entry point usable in Node so the documentation build can validate and render editable projects.
- Verify whitespace, escaping, and wrapped lines through the documentation playground and both web adapters.
