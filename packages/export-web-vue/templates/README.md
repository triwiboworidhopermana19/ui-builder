# Vue source

Use Node 24 and run:

```sh
npm install
npm run dev
```

## Edit the project

| Path | Contents |
| --- | --- |
| `src/pages/` | Page components, with a shared `product/ProductPage.vue` for catalog routes |
| `src/data/product-contract.ts` | Typed catalog fields, including prices, photos, and related product slugs |
| `src/data/products.ts` | Local catalog and `getProduct(slug)` lookup |
| `src/components/` | Editable Vue templates for shared components and product sections |
| `src/routes.ts` | Page routes |
| `src/styles/custom.css` | Your CSS, loaded after the generated styles |
| `src/styles/site.css`, `src/styles/layout.css` | Generated site and layout styles |
| `src/runtime/` | Editable TypeScript for browser interactions and the skeleton helper |
| `src/vendor/` | Bundled support utilities used by the browser runtime |
| `public/assets/` | Bundled images and other static assets |

Run `npm run typecheck` to check the generated types and `npm run build` to create `dist` for static hosting. See `EXPORT-NOTES.md` for project-specific export notes.

The catalog uses local data. When connecting your own API, map its response to the `Product` type and supply that object to `ProductPage.vue`. Edit the product layout in `ProductPage.vue` and the section templates in `src/components/`. Update product content in `src/data/products.ts`.

