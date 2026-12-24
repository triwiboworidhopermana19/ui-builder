# @ui-builder/code-ui

Adds Code panel, File tree, and Code workspace blocks to UI Builder. Use them for syntax-highlighted snippets, collapsible folders, and examples with several selectable files. The blocks display authored code as text.

Register `codeUiExtension` in a Vue host to install the fields, Vue views, and web renderers together. Build tools can import `codeDefinition` and `codeWebRenderers` from `@ui-builder/code-ui/definition` to validate and render projects without loading Vue components.

The technical documentation uses these blocks in its examples. See the [maintenance guide](AGENTS.md) for changes to their editor and export behavior.
