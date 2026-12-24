---
name: ui-builder-vue-runtime
description: Use when changing @ui-builder/vue-runtime shared Vue navigation helpers, icon controls, debounced search, or theme styles.
---

# Maintain Vue Runtime

- Follow the public subpaths in [the package manifest](../../../package.json). Keep shared controls independent of the editor and feature packages. Have callers supply feature-specific state and labels. The standalone export browser runtime lives in the Shared Web Export package.
- Use [the Vue extension type](../../../extensions.ts) for a package that contributes a component view alongside its Core definition. Keep export behavior in the feature's web contribution.
- Use [the page runtime](../../../src/page-runtime.ts) for scroll and link behavior. Preserve keyboard access, focus, and normal browser behavior for modified clicks and external links when changing navigation.
- Check cancellation and cleanup in [the debounced search composable](../../../src/use-debounced-search.ts) when changing its timing or mount lifecycle. Keep theme rules scoped to their intended hosts so they can be used in both the canvas and standalone preview.
- The monorepo’s Vue app builds this package. From the monorepo root, run `npm run typecheck`, `npm test -w @ui-builder/vue-runtime`, and the browser tests for the calling surface. For navigation changes, use `npm run test:browser -- test/browser/editor-pages.test.mjs test/browser/storefront-navigation.test.mjs`.
