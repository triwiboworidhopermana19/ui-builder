---
name: ui-builder-commerce-ui
description: Use when changing @ui-builder/commerce-ui storefront blocks, product navigation, demo shopping bag and checkout views, or Pasar Sela themes.
---

# Maintain Commerce UI

- Expose individual editor blocks through [the blocks entry point](../../../blocks.ts) and keep the legacy Vue component map in [the editor entry point](../../../editor.ts). Use the public extension contracts for new components. Consume host-provided layer and viewport renderers through [the host contract](../../../host.ts) and generic Vue behavior through `@ui-builder/vue-runtime`.
- Keep new storefront behavior here. Isolate Pasar Sela’s branding and theme behind [its own entry point](../../../pasar-sela.ts). Use saved catalog keys and SKUs for navigation and bag lines so editing a display name leaves references intact.
- Keep preview checkout local to the demo. Reuse the existing catalog, inventory, and shipping rules when editing the UI. Check quantity changes, cart totals, validation, and navigation together when changing purchase controls.
- The monorepo’s Vue app builds this package. From the monorepo root, run `npm run typecheck` and `npm test -w @ui-builder/commerce-ui`. Run `npm run test:browser -- test/browser/storefront-navigation.test.mjs test/browser/pasar-sela-editor.test.mjs` for storefront changes. Check the affected screens in mobile preview as well.
