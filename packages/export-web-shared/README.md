# @ui-builder/export-web-shared

Markup rendering, styles, and browser behavior shared by the Builder’s Website Preview and both web export adapters.

## Usage

Format adapters call `prepareWebExport(input, target, resources)` to obtain a renderer and an output finalizer. The format target defines page links, asset links, and public asset placement. `WebExportResources` lets the host supply styles, scripts, and optional icon and chart assets.

Browser source and styles are available through package asset subpaths such as `@ui-builder/export-web-shared/assets/site.css`.

## Development

Edit browser behavior in `assets/runtime/`, styles in `assets/styles/`, and export notes and other text templates in `templates/`. The build prepares the runtime, CSS, and embedded templates. Use Node 24 and run `npm run build` or `npm pack` in this directory. See the [maintenance guide](AGENTS.md) for export parity checks.
