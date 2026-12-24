import { renderTemplate, type ExportFiles, type ExportModel } from '@ui-builder/codegen'
import {
  componentLabel,
  jsLiteral,
  nameAllocator,
  type ExportRenderer,
} from '@ui-builder/export-web-shared'
import { isProductPage, productDetails } from '@ui-builder/export-web-shared/storefront'
import { createVueComponents } from './components/render-components.ts'
import { templates } from './generated/templates.ts'
import { collectProductFiles } from './product-files.ts'

const productPagePath = 'pages/product/ProductPage.vue'

export function vuePageDefinitions(document: ExportModel) {
  const allocateName = nameAllocator()
  const aliases = new Map(
    document.pages
      .filter((page) => !isProductPage(page))
      .map(({ id, slug }) => [id, `${allocateName(slug.replace(/-page$/, ''))}Page`]),
  )
  const productAlias = `${allocateName('Product')}Page`

  return document.pages.map((page) => {
    const product = productDetails(page)
    const alias = product ? productAlias : aliases.get(page.id)!

    return {
      alias,
      path: product ? productPagePath : `pages/${alias}.vue`,
      title: page.title,
      slug: page.slug,
      productSlug: product?.slug,
    }
  })
}

export function renderRoutes(
  definitions: ReturnType<typeof vuePageDefinitions>,
  home: ExportModel['home'],
  routeLayouts: ReadonlyMap<string, number>,
) {
  const homePage = definitions.find(({ slug }) => slug === home.slug)!
  const pageImports = new Set(
    definitions.map(({ alias, path }) => `import ${alias} from './${path}'`),
  )

  const routeEntries = definitions.map(({ slug, title, alias, productSlug }) => {
    const route = `  [${jsLiteral(slug)}, { component: ${alias}, title: ${jsLiteral(title)}`

    if (!productSlug) {
      return route + ' }],'
    }

    const layout = routeLayouts.get(productSlug)
    const layoutProp = layout ? `, layout: ${layout}` : ''
    const props = `, props: { product: getProduct(${jsLiteral(productSlug)})${layoutProp} }`

    return route + props + ' }],'
  })

  return renderTemplate(templates['routes.ts.tpl'], {
    pageImports: [...pageImports].join('\n'),
    productDataImport: definitions.some(({ productSlug }) => productSlug)
      ? "import { getProduct } from './data/products'\n"
      : '',
    routeEntries: routeEntries.join('\n'),
    homeSlug: jsLiteral(home.slug),
    homeComponent: homePage.alias,
    homeTitle: jsLiteral(homePage.title),
  })
}

export function renderVuePages(document: ExportModel, renderer: ExportRenderer) {
  const definitions = vuePageDefinitions(document)
  const pages = document.pages.map((page) => renderer.render(page))

  const products = collectProductFiles(renderer, pages)
  const components = createVueComponents(
    [...pages, ...products.roots],
    (id) => products.labels.get(id) ?? componentLabel(document.components[id]),
    products.textProps,
  )

  const files: ExportFiles = {}

  for (const [index, { path, productSlug }] of definitions.entries()) {
    if (productSlug) {
      continue
    }

    const file = 'src/' + path
    files[file] = components.renderPage(pages[index], file)
  }

  Object.assign(files, Object.fromEntries(components.renderComponents()))

  const productFiles = products.renderFiles(
    components.componentReference,
    'src/' + productPagePath,
    files,
  )
  Object.assign(files, productFiles.files)

  return { pages, definitions, files, routeLayouts: productFiles.routeLayouts }
}

export function renderApp(project: string, interactive: boolean) {
  return renderTemplate(templates['App.vue.tpl'], {
    runtimeImport: interactive ? "import { usePageInteractions } from './runtime/page'\n" : '',
    runtimeSetup: interactive ? '\nconst interactions = usePageInteractions()\n' : '',
    beforeMount: interactive ? '      interactions.dispose()\n' : '',
    mountRuntime: interactive ? '      interactions.mount()\n' : '',
    unmountRuntime: interactive ? '  interactions.dispose()\n' : '',
    rootAttributes: interactive ? ` ref="root" data-export-project="${project}"` : '',
  })
}
