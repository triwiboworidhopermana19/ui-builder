import { productDetails } from '@ui-builder/export-web-shared/storefront'
import { renderTemplate, type ExportFiles } from '@ui-builder/codegen'
import {
  attributes,
  escapeText,
  type BindingValue,
  type ElementNode,
  type ExportRenderer,
  type MarkupNode,
} from '@ui-builder/export-web-shared'
import { componentTag } from './components/render-components.ts'
import { templates } from './generated/templates.ts'

type ComponentReference = {
  component: string
  props: Record<string, BindingValue>
}

type ReadComponent = (node: ElementNode) => ComponentReference | undefined

function descriptionParagraph(node: ElementNode | undefined) {
  if (!node || node.tag !== 'div') {
    return
  }

  if (
    typeof node.attrs.class !== 'string' ||
    !node.attrs.class.split(' ').includes('layout-productDetails')
  ) {
    return
  }

  const children = node.children.filter(
    (child) =>
      !(typeof child !== 'string' && child.tag === 'h2' && child.attrs.class === 'container-title'),
  )

  if (children.length !== 1) {
    return
  }

  const child = children[0]

  if (
    typeof child !== 'string' &&
    child.tag === 'p' &&
    child.children.length === 1 &&
    typeof child.children[0] === 'string'
  ) {
    return { paragraph: child, text: child.children[0] }
  }
}

function svgMarkup(node: MarkupNode | undefined): string {
  if (node === undefined) {
    return ''
  }

  if (typeof node === 'string') {
    return escapeText(node)
  }

  return `<${node.tag}${attributes(node.attrs)}>${node.children.map(svgMarkup).join('')}</${node.tag}>`
}

function renderSectionVariants(markup: readonly string[], indentation: string) {
  if (markup.every((value) => value === markup[0])) {
    return markup[0]
  }

  const groups = new Map<string, number[]>()

  markup.forEach((value, index) => {
    if (!value) {
      return
    }

    const layouts = groups.get(value) ?? []
    layouts.push(index)
    groups.set(value, layouts)
  })

  return [...groups]
    .map(([value, layouts]) => {
      const expression =
        layouts.length === 1
          ? `(layout ?? 0) === ${layouts[0]}`
          : `[${layouts.join(', ')}].includes(layout ?? 0)`

      return `<template v-if="${expression}">\n${indentation}  ${value}\n${indentation}</template>`
    })
    .join('\n' + indentation)
}

function renderSectionTags(read: ReadComponent) {
  const names = new Set<string>()

  function call(node: ElementNode | undefined, bindings?: string) {
    if (!node) {
      return ''
    }

    const reference = read(node)

    if (!reference) {
      throw new Error('Missing Vue component for product page section')
    }

    names.add(reference.component)

    return componentTag(reference.component, reference.props, bindings)
  }

  return { names, call }
}

export function collectProductFiles(renderer: ExportRenderer, pages: readonly ElementNode[]) {
  const roots: ElementNode[] = []
  const labels = new Map<string, string>()
  const textProps = new Map<ElementNode, string>()

  function section(name: string, node: ElementNode | undefined) {
    if (!node || node.component) {
      return node
    }

    let id = `export:${name}`

    while (Object.hasOwn(renderer.document.components, id)) {
      id += ':'
    }

    labels.set(id, name)

    const root = { ...node, component: id }
    roots.push(root)

    return root
  }

  function description(nodes: ElementNode[]) {
    const match = nodes.length === 1 ? descriptionParagraph(nodes[0]) : undefined

    if (!match) {
      return { sections: nodes.map((node) => section('ProductDetails', node)) }
    }

    // The catalog supplies this text. The component keeps the Builder-authored markup and styles.
    const paragraph: ElementNode = { ...match.paragraph, children: [''] }
    textProps.set(paragraph, 'text')

    return {
      text: match.text,
      sections: [
        section('ProductDescription', {
          ...nodes[0],
          children: nodes[0].children.map((child) =>
            child === match.paragraph ? paragraph : child,
          ),
        }),
      ],
    }
  }

  const entries = renderer.document.pages.flatMap((page, index) => {
    const detail = renderer.productViews.get(page)
    const details = productDetails(page)

    if (!details || !detail) {
      return []
    }

    const { slug, card } = details
    const { header, showcase, purchase, share, reviews, related, thumbnail } = detail
    const root = pages[index]
    const descriptionContent = description(showcase.description)

    const product = {
      slug,
      sku: card.sku,
      name: card.title,
      category: card.category,
      maker: card.maker,
      description: descriptionContent.text,
      price: { label: card.price, minorUnits: purchase?.price ?? null },
      photos: showcase.photos,
      thumbnail,
      relatedSlugs: related?.slugs ?? [],
    }

    const settings = {
      pageClass: root.attrs.class,
      pageStyle: root.attrs.style,
      storeName: header.storeName,
      listingUrl: header.listingUrl,
      delivery: showcase.delivery,
      rating: showcase.rating,
      purchase: purchase && {
        limit: purchase.limit,
        stock: purchase.stock,
        payment: purchase.payment,
        checkoutUrl: purchase.checkoutUrl,
      },
    }

    return [
      {
        slug,
        product,
        settings,
        header,
        bag: section('ProductBag', header.bag),
        share: section('ProductShareDialog', share),
        description: descriptionContent,
        purchaseAction: section('ProductPurchaseAction', purchase?.action),
        reviews: section('ProductReviews', reviews),
        footers: root.children
          .slice(1)
          .flatMap((node) => (typeof node === 'string' ? [] : [section('ProductFooter', node)])),
      },
    ]
  })

  function renderFiles(
    read: ReadComponent,
    productPath: string,
    componentFiles: Readonly<ExportFiles>,
  ) {
    const files: ExportFiles = {}
    const routeLayouts = new Map<string, number>()

    if (!entries.length) {
      return { files, routeLayouts }
    }

    const { names, call } = renderSectionTags(read)
    const layouts = new Map<string, number>()

    const views = entries.flatMap((entry) => {
      const descriptionBinding =
        entry.description.text === undefined ? '' : ' :text="product.description"'

      const view = {
        settings: entry.settings,
        bag: entry.bag ? '<div class="product-page-bag">' + call(entry.bag) + '</div>' : '',
        share: call(entry.share),
        description:
          entry.description.sections
            .map((node) => call(node, descriptionBinding))
            .join('\n            ') ||
          '<p v-if="product.description">{{ product.description }}</p>',
        purchaseAction: call(entry.purchaseAction, ' :disabled="!purchaseLimit"'),
        reviews: call(entry.reviews) || templates['product-empty-reviews.vue.tpl'].trim(),
        footers: entry.footers.map((node) => call(node)).join('\n    '),
      }

      const key = JSON.stringify(view)
      const match = layouts.get(key)

      if (match !== undefined) {
        routeLayouts.set(entry.slug, match)
        return []
      }

      routeLayouts.set(entry.slug, layouts.size)
      layouts.set(key, layouts.size)

      return [view]
    })

    const multiple = views.length > 1
    const firstSettings = JSON.stringify(views[0].settings, null, 2)
    const sameSettings = views.every(
      ({ settings }) => JSON.stringify(settings, null, 2) === firstSettings,
    )

    const { header } = entries[0]
    const iconName = allocateProductIconName(componentFiles)

    files[`src/components/${iconName}.vue`] = renderTemplate(templates['ProductIcon.vue.tpl'], {
      back: svgMarkup(header.backIcon),
      share: svgMarkup(header.shareIcon),
      chevron: svgMarkup(header.chevron),
    })
    names.add(iconName)

    files[productPath] = renderTemplate(templates['ProductPage.vue.tpl'], {
      imports: [...names]
        .map((name) => `import ${name} from '../../components/${name}.vue'`)
        .join('\n'),
      icon: iconName,
      pageValue: sameSettings ? 'page' : 'page.value',
      layoutProp: multiple ? '; layout?: number' : '',
      settings: sameSettings
        ? `const page: ProductLayout = ${firstSettings}`
        : `const layouts: ProductLayout[] = ${JSON.stringify(
            views.map(({ settings }) => settings),
            null,
            2,
          )}\nconst page = computed(() => layouts[props.layout ?? 0] ?? layouts[0])`,
      bag: renderSectionVariants(
        views.map(({ bag }) => bag),
        '          ',
      ),
      share: renderSectionVariants(
        views.map(({ share }) => share),
        '      ',
      ),
      description: renderSectionVariants(
        views.map(({ description }) => description),
        '            ',
      ),
      purchaseAction: renderSectionVariants(
        views.map(({ purchaseAction }) => purchaseAction),
        '            ',
      ),
      reviews: renderSectionVariants(
        views.map(({ reviews }) => reviews),
        '        ',
      ),
      footers: renderSectionVariants(
        views.map(({ footers }) => footers),
        '    ',
      ),
    })

    files['src/data/product-contract.ts'] = templates['product-contract.ts']
    files['src/data/products.ts'] = renderTemplate(templates['product-data.ts.tpl'], {
      products: JSON.stringify(
        Object.fromEntries(entries.map(({ slug, product }) => [slug, product])),
        null,
        2,
      ),
    })

    return { files, routeLayouts }
  }

  return { roots, labels, textProps, renderFiles }
}

function allocateProductIconName(files: Readonly<ExportFiles>) {
  let index = 1
  let name = 'ProductIcon'

  while (Object.hasOwn(files, `src/components/${name}.vue`)) {
    name = 'ProductIcon' + ++index
  }

  return name
}
