# @ui-builder/codegen

The adapter API and export model for UI Builder. It validates project data, resolves export assets and page metadata, and checks the paths returned by adapters.

## Usage

```ts
import { exportAdapterApiVersion, exportProject, type ExportAdapter } from '@ui-builder/codegen'

const pageList: ExportAdapter = {
  id: 'page-list',
  label: 'Page list',
  detail: 'Export page titles as text.',
  apiVersion: exportAdapterApiVersion,
  generate({ model }) {
    return { files: { 'pages.txt': model.pages.map(({ title }) => title).join('\n') } }
  },
}

const result = await exportProject(project, pageList)
```

`project` is a `BuilderProject` from `@ui-builder/core`. Browser or server hosts can provide asset loading through the third argument to `exportProject`.

Codegen validates Core documents by default, using `options.extensions` for registered components. A host with its own document format can supply `options.prepareProject` and return a validated project snapshot. The preparation can also resolve layer data, supply notices and component labels, and derive extra pages while Codegen walks the layout. Derived pages carry serializable, adapter-specific data in `page.extension` and declare any additional images to bundle.

## Template tooling

`ui-builder-compile-templates` reads UTF-8 files in a package's `templates` directory during its build. It produces `src/generated/templates.ts` so the files can be bundled as strings in either a browser or Node.

Use `renderTemplate` to supply values for `{{field}}` placeholders. Escape values for their destination format before substitution. Generated files belong in build output.

## Development

Use Node 24. Run `npm run build` to compile the package and `npm pack` to create an installable tarball. The package depends on `@ui-builder/core`.

See the [maintenance guide](AGENTS.md) for adapter and archive path checks.
