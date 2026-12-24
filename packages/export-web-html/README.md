# @ui-builder/export-web-html

The static HTML adapter for UI Builder. It generates HTML pages, shared component fragments, styles, and classic browser scripts. Static projects can be opened directly from disk.

## Usage

```ts
import { exportProject } from '@ui-builder/codegen'
import { createHtmlAdapter } from '@ui-builder/export-web-html'

const result = await exportProject(project, createHtmlAdapter(resources))
```

The host provides a `BuilderProject` and `WebExportResources`. Import `@ui-builder/export-web-html/manifest` to show the adapter in a format picker before loading the generator.

## Development

Edit the HTML shell, README files, and startup script in `templates`. Use Node 24 and run `npm run build` or `npm pack` in this directory. The package depends on `@ui-builder/codegen` and `@ui-builder/export-web-shared`.

See the [maintenance guide](AGENTS.md) for standalone browser and export checks.
