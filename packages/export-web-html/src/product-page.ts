import { renderTemplate, type ExportFiles } from '@ui-builder/codegen'
import type { ProductPage } from '@ui-builder/export-web-shared/storefront'
import {
  escapeText,
  html,
  type ElementNode,
  type ExportRenderer,
  type MarkupNode,
} from '@ui-builder/export-web-shared'
import type { createHtmlTemplates } from './component-templates.ts'
import { templates } from './generated/templates.ts'

export const productCatalogScript = 'assets/products.js'
export const productPageScript = 'assets/runtime/product-page.js'

function normalDescription(nodes: ElementNode[]) {
  if (nodes.length !== 1) {
    return
  }

  const [section] = nodes
  const children = section.children.filter(
    (child) => typeof child === 'string' || child.attrs.class !== 'container-title',
  )
  const paragraph = children[0]

  if (
    children.length !== 1 ||
    typeof paragraph === 'string' ||
    paragraph.tag !== 'p' ||
    paragraph.children.length !== 1 ||
    typeof paragraph.children[0] !== 'string'
  ) {
    return
  }

  const boundParagraph = {
    ...paragraph,
    attrs: { ...paragraph.attrs, 'data-product-text': 'description' },
    children: [],
  }

  return {
    text: paragraph.children[0],
    section: {
      ...section,
      children: section.children.map((child) => (child === paragraph ? boundParagraph : child)),
    },
  }
}

function createProductSections(
  renderTemplatePage: ReturnType<typeof createHtmlTemplates>['renderPage'],
) {
  const sections = new Map<string, { id: string; markup: string }>()
  const counts = new Map<string, number>()
  let usesComponents = false

  function part(name: string, nodes: readonly MarkupNode[]) {
    const markup = nodes
      .map((node) => {
        if (typeof node === 'string') {
          return escapeText(node)
        }

        const result = renderTemplatePage(node)
        usesComponents ||= result.usesTemplates

        return result.markup
      })
      .join('\n')

    if (!markup) {
      return
    }

    const key = name + ':' + markup
    const existing = sections.get(key)

    if (existing) {
      return existing.id
    }

    const count = (counts.get(name) ?? 0) + 1
    counts.set(name, count)

    const id = 'product-' + name + (count > 1 ? '-' + count : '')
    sections.set(key, { id, markup })

    return id
  }

  return {
    part,
    usesComponents: () => usesComponents,
    templates: () =>
      [...sections.values()]
        .map(({ id, markup }) => `<template id="${id}">\n${markup}\n</template>`)
        .join('\n\n'),
  }
}

export function renderProductPage(
  renderer: ExportRenderer,
  pages: readonly (readonly [ProductPage, ElementNode])[],
  renderTemplatePage: ReturnType<typeof createHtmlTemplates>['renderPage'],
  project: string,
  files: ExportFiles,
) {
  const sections = createProductSections(renderTemplatePage)
  const layouts = new Map<string, number>()

  const products = pages.map(([page, root]) => {
    const detail = renderer.productViews.get(page)!
    const { slug, card } = page.extension.data
    const { header, showcase, purchase, reviews, related, thumbnail } = detail

    const description = normalDescription(showcase.description)
    const layout = {
      className: root.attrs.class,
      style: root.attrs.style,
      storeName: header.storeName,
      listingUrl: header.listingUrl,
      bag: sections.part('bag', header.bag ? [header.bag] : []),
      description: sections.part(
        'description',
        description ? [description.section] : showcase.description,
      ),
      delivery: showcase.delivery,
      purchase: purchase && {
        action: sections.part('purchase-action', [purchase.action]),
        checkoutUrl: purchase.checkoutUrl,
        limit: purchase.limit,
        stock: purchase.stock,
        payment: purchase.payment,
      },
      reviews: sections.part('reviews', reviews ? [reviews] : []),
      footer: sections.part('footer', root.children.slice(1)),
    }

    const key = JSON.stringify(layout)

    if (!layouts.has(key)) {
      layouts.set(key, layouts.size)
    }

    const layoutIndex = layouts.get(key)!

    return [
      slug,
      {
        name: card.title,
        category: card.category,
        maker: card.maker,
        sku: card.sku,
        description: description?.text,
        price: { label: card.price, minorUnits: purchase?.price ?? null },
        photos: showcase.photos,
        thumbnail,
        rating: showcase.rating || undefined,
        relatedSlugs: related?.slugs ?? [],
        layout: layoutIndex || undefined,
      },
    ] as const
  })

  files[productCatalogScript] = renderTemplate(templates['products.js.tpl'], {
    products: JSON.stringify(Object.fromEntries(products), null, 2),
    layouts: JSON.stringify(
      [...layouts.keys()].map((key) => JSON.parse(key) as unknown),
      null,
      2,
    ),
  })

  files[productPageScript] = templates['product-page.js']

  const first = pages[0][0]
  const { header, share } = renderer.productViews.get(first)!

  const markup = renderTemplate(templates['product.html.tpl'], {
    project: escapeText(project),
    home: escapeText(renderer.link(first, renderer.document.home)),
    backIcon: html(header.backIcon),
    shareIcon: header.shareIcon ? html(header.shareIcon) : '',
    chevron: html(header.chevron),
    shareDialog: html(share),
    sections: sections.templates(),
  })

  return { markup, usesComponents: sections.usesComponents() }
}
