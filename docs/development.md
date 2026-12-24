# Development guide

## Editor source

Core defines the basic palette. Feature packages own their definitions and starter blocks. The [project preset](../packages/project-preset/src/components/component-definitions.ts) and [editor registry](../src/features/editor/component-registry.ts) assemble the standard editor.

The editor interface lives in [BuilderEditor.vue](../src/features/editor/BuilderEditor.vue), with separate canvas and properties components. [useBuilderEditor.ts](../src/features/editor/useBuilderEditor.ts) owns the layout, selection, and edit history.

Vue templates use Tailwind CSS utilities for styling. Shared colors and editor utilities live in [src/style.css](../src/style.css), and Vite compiles them with the official Tailwind plugin.

## Installable workspace packages

The Vue editor runs from the root application. Its project model and exporters are npm workspaces under `packages/`. Each package owns its build configuration, compiled JavaScript, and TypeScript declarations.

The [package list](../README.md#packages) links to package documentation. Each workspace also has an `AGENTS.md` that points to its local maintenance skill.

`npm run dev` publishes Library assets and builds the packages before starting the editor. Run `npm run build:packages` to refresh compiled source during development. Run `npm run assets:publish` to refresh images from installed packages. [Library asset setup](extensions.md#ship-library-images)

Run `npm run clean:dist` to remove compiled output from the app and workspace packages before a fresh build.

The editor and `npm run typecheck` use the workspace source through the `ui-builder-source` TypeScript condition. Package builds and Node imports use the compiled package entries.

Use `npm pack -w @ui-builder/export-web-html` or `npm pack -w @ui-builder/export-web-vue` to pack a format adapter. For a local install, include tarballs for its workspace dependencies as declared in the package manifests. In a standalone checkout of a buildable library, install its declared dependencies, then run `npm run build` and `npm pack`.

### Feature packages

| Package                      | Responsibility                                                                         |
| ---------------------------- | -------------------------------------------------------------------------------------- |
| `@ui-builder/core`           | Basic components, layout operations, and the plain project reader                      |
| `@ui-builder/commerce`       | Catalog, checkout contracts, storefront definitions, and storefront templates          |
| `@ui-builder/commerce-ui`    | Vue storefront blocks and themes                                                       |
| `@ui-builder/dashboard`      | Reporting data, dashboard definitions, and starter layouts                             |
| `@ui-builder/dashboard-ui`   | Vue dashboard, chart, and table blocks                                                 |
| `@ui-builder/landing-pages`  | Marketing sections and testimonial templates                                           |
| `@ui-builder/project-preset` | Standard project reader, compatibility with older documents, and the assembled Library |

Use `@ui-builder/project-preset` for projects authored in the standard editor. Use `@ui-builder/core` for basic documents and explicitly registered extensions. Source imports for features now point to their owning packages. For example, import `@ui-builder/commerce/catalogProducts` for catalog records, `@ui-builder/commerce/orders` for order contracts, and `@ui-builder/dashboard/dashboardData` for reporting. The preset still reads the existing project JSON and preserves saved component keys.

Codegen depends on Core for project validation. The editor passes its preset reader and storefront page preparation through `ExportOptions.prepareProject`. Shared web rendering uses the shipped feature models for catalog routes and dashboard output. [Editor export preparation](../src/features/editor/export/prepare-project.ts)

Import `createHtmlAdapter` from `@ui-builder/export-web-html` and `createVueAdapter` from `@ui-builder/export-web-vue`. Both take `WebExportResources` from `@ui-builder/export-web-shared`.

### Edit exported files

The exported README files, page shells, and Vue project configuration live in these source directories:

- [HTML templates](../packages/export-web-html/templates)
- [Vue templates](../packages/export-web-vue/templates)
- [Shared templates](../packages/export-web-shared/templates)

`npm run build:packages` reads these files and bundles them as strings. Edit the source templates and rerun the build to use the changes in the editor and packaged adapters.

### Add an export adapter

Define an `ExportAdapter` and add it to the adapter list passed to `BuilderEditor` through its `export-adapters` prop. The export dialog takes its choices from that list. The root application’s default HTML and Vue registrations live in [export-adapters.ts](../src/features/editor/export/export-adapters.ts).

See the [codegen README](../packages/codegen/README.md) for a minimal adapter example.

Call `exportProject(project, adapter, options)` to run an adapter independently of the editor. The adapter receives a versioned JSON-serializable model, bundled image bytes, and preparation notices. It returns files and any additional notices. The host supplies image loading and any resources an adapter needs. The built-in web adapters use `WebExportResources` for styles, scripts, icons, and charts.

## Tests

Run `npm test` from the repository root for the full check and browser suite. For focused Node runs, build the workspace packages first with `npm run build:packages`.

| Suite                             | Location                               | Command                                   |
| --------------------------------- | -------------------------------------- | ----------------------------------------- |
| Single package                    | `packages/<name>/test/`                | `npm test -w @ui-builder/<name>`          |
| All package suites                | `packages/*/test/`                     | `npm run test:packages`                   |
| Editor unit tests                 | Alongside the owning feature in `src/` | `npm run test:src`                        |
| Cross-package and app integration | `test/integration/`                    | `npm run test:integration`                |
| Browser workflows                 | `test/browser/`                        | `npm run test:browser` after an app build |

`npm run test:node` runs the three Node groups together. Keep package fixtures with their suite and shared browser and integration fixtures under `test/`.

## Dependency updates

Run `npm run security` to audit the locked dependency tree. Follow the [dependency review skill](../.agents/skills/dependency-review/SKILL.md) before installing an updated tree.

Project instructions and the builder skill are indexed in [AGENTS.md](../AGENTS.md).
