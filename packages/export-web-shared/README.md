# @ui-builder/export-web-shared

Markup rendering, styles, browser behavior shared by the HTML and Vue export adapters.

## Usage

Format adapters call `prepareWebExport(input, target, resources)` to obtain a renderer and an output finalizer. The format target defines page links, asset links, public asset placement. `WebExportResources` lets the host supply styles, scripts, and optional icon and chart assets.

Browser source and styles are available through package asset subpaths such as `@ui-builder/export-web-shared/assets/site.css`.

## Development

Edit shared skeleton assets and export notes in `templates`. The build bundles those templates as strings. Use Node 24 and run `npm run build` or `npm pack` in this directory. The package uses `@ui-builder/core` for project data, `@ui-builder/codegen` for the export model.
