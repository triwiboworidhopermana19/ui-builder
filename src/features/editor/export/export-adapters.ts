import { htmlExportManifest } from '@ui-builder/export-web-html/manifest'
import { vueExportManifest } from '@ui-builder/export-web-vue/manifest'
import type { ExportAdapter, ExportOptions } from '@ui-builder/codegen'
import { normalizeImageSource } from '@ui-builder/project-preset/componentDefinitions'
import type { WebExportResources } from '@ui-builder/export-web-shared'
import { editorExtensions, extensionWebRenderers } from '../builder-extensions'
import { libraryImageUrl } from '../library/library-image-url'

export async function loadBrowserSiteStyles() {
  const [site, storefront] = await Promise.all([
    import('@ui-builder/export-web-shared/assets/site.css?raw'),
    import('@ui-builder/export-web-shared/assets/storefront-listing.css?raw'),
  ])

  return site.default + storefront.default
}

export const browserWebResources = {
  extensions: extensionWebRenderers,

  async loadIcons() {
    try {
      const base = import.meta.env.BASE_URL
      const [sprite, license] = await Promise.all([
        fetch(base + 'icons/lucide.svg'),
        fetch(base + 'licenses/lucide-ISC.txt'),
      ])

      if (sprite.ok && license.ok) {
        return { sprite: await sprite.text(), license: await license.text() }
      }
    } catch {
      return undefined
    }
  },
} satisfies Pick<WebExportResources, 'extensions' | 'loadIcons'>

const resources: WebExportResources = {
  ...browserWebResources,

  async loadRuntime() {
    const [
      styles,
      core,
      catalog,
      navigation,
      carousel,
      countdown,
      contactForm,
      productDetails,
      shoppingBag,
      reviews,
      reporting,
    ] = await Promise.all([
      loadBrowserSiteStyles(),
      import('@ui-builder/export-web-shared/assets/runtime/core.js?raw'),
      import('@ui-builder/export-web-shared/assets/runtime/catalog.js?raw'),
      import('@ui-builder/export-web-shared/assets/runtime/navigation.js?raw'),
      import('@ui-builder/export-web-shared/assets/runtime/carousel.js?raw'),
      import('@ui-builder/export-web-shared/assets/runtime/countdown.js?raw'),
      import('@ui-builder/export-web-shared/assets/runtime/contact-form.js?raw'),
      import('@ui-builder/export-web-shared/assets/runtime/product-details.js?raw'),
      import('@ui-builder/export-web-shared/assets/runtime/shopping-bag.js?raw'),
      import('@ui-builder/export-web-shared/assets/runtime/reviews.js?raw'),
      import('@ui-builder/export-web-shared/assets/runtime/reporting.js?raw'),
    ])

    return {
      styles,
      interactions: {
        core: core.default,
        catalog: catalog.default,
        navigation: navigation.default,
        carousel: carousel.default,
        countdown: countdown.default,
        'contact-form': contactForm.default,
        'product-details': productDetails.default,
        'shopping-bag': shoppingBag.default,
        reviews: reviews.default,
        reporting: reporting.default,
      },
    }
  },

  async loadCharts() {
    const [{ default: chart }, { default: notice }] = await Promise.all([
      import('virtual:chart-export'),
      import('../../../../node_modules/echarts/NOTICE?raw'),
    ])

    if ('script' in chart) {
      return { ...chart, notice }
    }

    const response = await fetch(chart.url)

    if (!response.ok) {
      throw new Error('Chart export resources are unavailable.')
    }

    return { script: await response.text(), license: chart.license, notice }
  },
}

async function requestLocalImage(source: string, options?: RequestInit) {
  const path = normalizeImageSource(source)

  if (!path?.startsWith('/')) {
    return
  }

  const response = await fetch(libraryImageUrl(path), {
    ...options,
    redirect: 'error',
  })

  if (response.ok && response.headers.get('content-type')?.startsWith('image/')) {
    return response
  }
}

export const browserExportOptions: ExportOptions = {
  extensions: editorExtensions,
  async prepareProject(project, extensions) {
    const { prepareEditorProject } = await import('./prepare-project')

    return prepareEditorProject(project, extensions)
  },
  async loadImage(source) {
    const response = await requestLocalImage(source)

    if (response) {
      return new Uint8Array(await response.arrayBuffer())
    }
  },
}

export async function canLoadLocalImage(source: string, signal: AbortSignal) {
  try {
    return Boolean(await requestLocalImage(source, { method: 'HEAD', signal }))
  } catch {
    return false
  }
}

export type EditorExportAdapter = ExportAdapter & { verificationFormat?: 'html' | 'vue' }

function createBrowserExportResources(styles: string): WebExportResources {
  return {
    ...resources,
    async loadRuntime() {
      const runtime = await resources.loadRuntime()

      return { ...runtime, styles: runtime.styles + styles }
    },
  }
}

export function createBrowserExportAdapters(styles = ''): readonly EditorExportAdapter[] {
  const themedResources = createBrowserExportResources(styles)

  return [
    {
      ...htmlExportManifest,
      verificationFormat: 'html',
      async generate(input) {
        const { createHtmlAdapter } = await import('@ui-builder/export-web-html')

        return createHtmlAdapter(themedResources).generate(input)
      },
    },
    {
      ...vueExportManifest,
      verificationFormat: 'vue',
      async generate(input) {
        const { createVueAdapter } = await import('@ui-builder/export-web-vue')

        return createVueAdapter(themedResources).generate(input)
      },
    },
  ]
}

export const browserExportAdapters = createBrowserExportAdapters()
