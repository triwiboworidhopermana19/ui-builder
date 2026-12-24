---
name: ui-builder-commerce
description: Use when changing @ui-builder/commerce and working on authored catalog records, storefront templates, checkout contracts, or saved storefront fields.
---

# Maintain Commerce

- Keep catalog, checkout, and storefront model logic independent of Vue. Use this package’s public subpaths in the editor, preset, and exports.
- Keep saved catalog IDs, product slugs, and supported layer keys stable. Use the [shared product reader](../../../src/catalog/shared-product.ts) with the host’s layout decoder.
- Run the catalog and checkout assertions from the monorepo root. Exercise both web exports for a change to checkout or product routing.
