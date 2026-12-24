# @ui-builder/commerce

Owns the storefront data model and commerce rules used by the Builder, its previews, and its web exports. It defines catalog records, saved storefront fields, shopping bags, shipping, checkout validation, and order data. Vue storefront views live in `@ui-builder/commerce-ui`.

Use `@ui-builder/commerce/catalogProducts` to validate product records and resolve catalog-linked layers. `@ui-builder/commerce/storefrontTemplates` provides starter storefronts. The `@ui-builder/commerce/contract` and `@ui-builder/commerce/orders` entries expose the checkout and order contracts.

From the monorepo root, build the workspace packages and run `npm test -w @ui-builder/commerce`. See the [maintenance guide](AGENTS.md) for compatibility and export checks.
