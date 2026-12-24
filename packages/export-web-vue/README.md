# @ui-builder/export-web-vue

The Vue source adapter for UI Builder. It generates a Vite project with typed Vue components, page routes, styles, and browser modules for the features that the project uses.

## Usage

```ts
import { exportProject } from '@ui-builder/codegen'
import { createVueAdapter } from '@ui-builder/export-web-vue'

const result = await exportProject(project, createVueAdapter(resources))
```

The host provides a `BuilderProject` and `WebExportResources`. Import `@ui-builder/export-web-vue/manifest` to show the adapter in a format picker before loading the generator.

## Development

Edit the generated project shell, README, and build configuration in `templates`. Use Node 24 and run `npm run build` or `npm pack` in this directory. The package depends on `@ui-builder/codegen` and `@ui-builder/export-web-shared`.

See the [maintenance guide](AGENTS.md) for generated project and browser checks.
