---
name: ui-builder-export-web-html
description: Use when changing @ui-builder/export-web-html static pages, shared HTML templates, relative links, or classic script startup.
---

# Maintain HTML Export

- Start at [`createHtmlAdapter`](../../../src/index.ts) and [the target](../../../src/target.ts). Keep page links, shared template references, styles, and assets relative so the extracted `index.html` works from disk and when hosted under a subdirectory.
- Use [component templates](../../../src/component-templates.ts) for reusable markup. For the existing [product layout](../../../src/product-page.ts), preserve one shared detail page and resolve the catalog record by slug before starting gallery and bag behavior. Load local data without requiring a fetch from `file://`.
- Keep scaffolding in [templates](../../../templates/) and use shared markup and escaping helpers. Preserve the generated `assets/custom.css` entry point and its load order after the generated styles.
- Emit [extension scripts](../../../src/runtime.ts) only for pages that contain their registered components. Run them after the page and shared templates are ready.
- Run `npm run build` in the package after installing workspace dependencies. In the monorepo, rebuild packages, run `npm test -w @ui-builder/export-web-html`, and run the web integration suite. For output changes, open a fresh extraction from disk and exercise direct links and the affected browser controls.
