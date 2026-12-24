---
name: ui-builder-export-web-vue
description: Use when changing @ui-builder/export-web-vue generated Vite projects, typed Vue component props, shared page layouts, or runtime modules.
---

# Maintain Vue Export

- Start at [`createVueAdapter`](../../../src/index.ts), then follow [page generation](../../../src/pages.ts) and [component rendering](../../../src/components/render-components.ts). Generate editable Vue SFCs with meaningful typed props. Preserve sharing where the authored structure matches and retain real layout differences.
- For the existing [product output](../../../src/product-files.ts), keep the detail layout reusable and pass product content through the [typed contract](../../../templates/product-contract.ts). Preserve product URLs and direct navigation when changing the generated route or data shape.
- Keep generated runtime modules in TypeScript and use [the adapter’s runtime pipeline](../../../src/runtime.ts) to collect them. Keep the export installable with its own scaffold and preserve `src/styles/custom.css` as the stylesheet loaded after generated styles.
- Place feature-supplied runtime modules with generated [extension mounting](../../../templates/extension-runtime.ts.tpl). Mount the instances on each page and abort their listeners and timers on navigation.
- Run `npm run build` in the package after installing workspace dependencies. From the monorepo root, rebuild packages, run `npm test -w @ui-builder/export-web-vue`, and run the web integration suite. For output changes, extract a fresh export, run `npm install`, `npm run typecheck`, and `npm run build` there, then exercise the affected pages in the browser.
