---
name: ui-builder-codegen
description: Use when changing @ui-builder/codegen adapter registration, validated export models, asset collection, or generated archive paths.
---

# Maintain Codegen

- Start at [`exportProject` and `registerExportAdapters`](../../../src/index.ts). The engine validates the project, prepares the export model, and validates adapter results. Keep framework markup, output filenames specific to a target, and new feature-specific rendering in the relevant adapter or feature package.
- Keep the [model](../../../src/model/document.ts) usable by multiple targets. Preserve the adapter API version and generated route and asset identities when possible. Plan compatibility for callers when changing a public contract.
- Pass `ExportOptions.extensions` into project validation and collect the assets declared by registered fields. Keep the export model serializable and keep feature callbacks in the caller's registry or adapter resources.
- Use the existing [archive path helpers](../../../src/archive-paths.ts). Verify that normalized paths stay inside the archive and that collisions produce an explicit error. Apply escaping in the adapter for its output context.
- Run `npm run build` in the package after installing workspace dependencies. From the monorepo root, build the packages and run `npm test -w @ui-builder/codegen` for adapter and navigation changes.
