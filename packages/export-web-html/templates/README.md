# HTML website

Open `index.html` in a browser. Keep the other pages and the `assets` directory beside it. To deploy the site, publish the extracted directory to a static host.

To preview over HTTP, run `npx serve` in the extracted folder. The included `serve.json` keeps the query strings used by product links.

## Edit the site

| Path | Contents |
| --- | --- |
| `index.html`, `page-*.html` | Home and other pages |
| `product.html` | Shared product layout, opened with a URL such as `product.html?slug=example` |
| `assets/products.js` | Local catalog and product layout settings |
| `assets/components.js` | Shared component templates, when present |
| `assets/custom.css` | Your CSS, loaded after the generated styles |
| `assets/site.css`, `assets/layout.css` | Generated site and layout styles |
| `assets/runtime/` | Browser interactions used by the pages |

Edit a shared template in `assets/components.js` to update the pages that use it. Page-level values such as product names and links are stored on each template reference. Keep JavaScript enabled to display the shared components.

Edit product detail templates in `product.html` and product content in `assets/products.js`. The browser selects the catalog record by slug and renders the detail page before initializing gallery and cart controls.

See `EXPORT-NOTES.md` for project-specific export notes.

