import { readFile, writeFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import { dirname } from 'node:path'
import { compile } from 'tailwindcss'

async function compileTailwind(source) {
  const stylesheet = '@import "tailwindcss/theme.css" layer(theme);\n' + source
  const result = await compile(stylesheet, {
    async loadStylesheet(id) {
      const url = import.meta.resolve(id)
      const path = fileURLToPath(url)
      const content = await readFile(path, 'utf8')

      return { path, base: dirname(path), content }
    },
  })

  return result.build([])
}

async function buildStylesheet(output, styles, transform = (source) => source) {
  const sources = await Promise.all(
    styles.map((file) => readFile(new URL(`../assets/styles/${file}`, import.meta.url), 'utf8')),
  )

  const stylesheet = await transform(sources.join('\n'))
  await writeFile(new URL(`../dist/${output}`, import.meta.url), stylesheet)
}

// Keep each source in cascade order. The storefront sheet also serves the editor.
await Promise.all([
  buildStylesheet(
    'site.css',
    [
      'layout.css',
      'catalog.css',
      'surfaces.css',
      'dashboard.css',
      'dashboard-workspace.css',
      'dashboard-actions.css',
      'typography-and-controls.css',
      'content-blocks.css',
      'carousel.css',
      'reporting.css',
      'record-cards.css',
      'record-details.css',
      'ranked-report.css',
      'product-detail.css',
      'shopping-bag.css',
      'responsive.css',
      'checkout.css',
      'contact-form.css',
    ],
    compileTailwind,
  ),
  buildStylesheet('storefront-listing.css', [
    'storefront-catalog.css',
    'storefront-header.css',
    'mobile-navigation.css',
    'storefront-product-info.css',
    'storefront-purchase.css',
    'storefront-product-page.css',
    'storefront-bag.css',
    'storefront-reviews.css',
  ]),
])
