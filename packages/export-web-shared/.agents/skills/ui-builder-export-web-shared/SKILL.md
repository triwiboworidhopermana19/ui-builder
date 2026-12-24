---
name: ui-builder-export-web-shared
description: Use when changing @ui-builder/export-web-shared markup, output escaping, CSS, or browser behavior consumed by both HTML and Vue exports.
---

# Maintain Shared Web Export

- Start at [`prepareWebExport`](../../../src/index.ts) for output setup and [the shared renderer](../../../src/render.ts) for markup. Use the target contract for links and asset URLs. Keep target-specific output in its own adapter and use the shared [markup helpers](../../../src/markup.ts) for encoding.
- Edit [the typed browser sources](../../../assets/runtime/) and rebuild through [the runtime build script](../../../scripts/build-runtime.mjs). The package supplies compiled browser scripts for HTML and typed source for Vue. Select runtime assets based on the features present and preserve listener and timer cleanup when a page changes.
- Keep shared rendering independent of the editor and either adapter. Treat existing storefront and reporting implementations as compatibility paths. Keep new domain rules in the feature that owns them.
- Use [the web extension contract](../../../src/extensions.ts) to accept feature-supplied renderers and record the styles and runtimes used by the rendered components. Keep executable source in the trusted resources supplied by the host.
- Run `npm run build` in the package after installing workspace dependencies. From the monorepo root, rebuild packages and run `npm test -w @ui-builder/export-web-shared` and `npm run test:integration`. Use `npm run test:browser -- test/browser/export-parity.test.mjs` when changing visible output or interactions.
