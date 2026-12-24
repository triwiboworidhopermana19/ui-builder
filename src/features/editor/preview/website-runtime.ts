import {
  browserFeatures,
  usedExtensionRuntimes,
  type ElementNode,
  type RuntimeFeature,
  type WebExtensionRuntimes,
} from '@ui-builder/export-web-shared'
import type { RuntimeFeature as MountFeature } from '@ui-builder/export-web-shared/assets/runtime/types.ts'

const features: Record<RuntimeFeature, () => Promise<{ default: MountFeature }>> = {
  catalog: () => import('@ui-builder/export-web-shared/assets/runtime/catalog.ts'),
  navigation: () => import('@ui-builder/export-web-shared/assets/runtime/navigation.ts'),
  carousel: () => import('@ui-builder/export-web-shared/assets/runtime/carousel.ts'),
  countdown: () => import('@ui-builder/export-web-shared/assets/runtime/countdown.ts'),
  'contact-form': () => import('@ui-builder/export-web-shared/assets/runtime/contact-form.ts'),
  'product-details': () =>
    import('@ui-builder/export-web-shared/assets/runtime/product-details.ts'),
  'shopping-bag': () => import('@ui-builder/export-web-shared/assets/runtime/shopping-bag.ts'),
  reviews: () => import('@ui-builder/export-web-shared/assets/runtime/reviews.ts'),
  reporting: () => import('@ui-builder/export-web-shared/assets/runtime/reporting.ts'),
}

type ExtensionMount = (input: { root: HTMLElement; signal: AbortSignal }) => void

async function loadExtension(source: string): Promise<ExtensionMount> {
  // Only the renderer's installed extension registry supplies executable source.
  const url = URL.createObjectURL(
    new Blob([`export default (${source})`], { type: 'text/javascript' }),
  )

  try {
    const module: { default: ExtensionMount } = await import(/* @vite-ignore */ url)

    return module.default
  } finally {
    URL.revokeObjectURL(url)
  }
}

export async function mountWebsiteRuntime(
  root: HTMLElement,
  page: ElementNode,
  runtimes: WebExtensionRuntimes,
  signal: AbortSignal,
) {
  const names = browserFeatures(page)
  const extensions = usedExtensionRuntimes(runtimes, [page])

  const [browserMounts, extensionMounts, charts] = await Promise.all([
    Promise.all(
      names.map(async (name) => {
        const { default: mount } = await features[name]()

        return { name, mount }
      }),
    ),
    Promise.all(
      extensions.map(async ([key, runtime]) => {
        const mount = await loadExtension(runtime.html)

        return { key, mount }
      }),
    ),
    root.querySelector('[data-chart]')
      ? import('@ui-builder/dashboard-ui/chart-export')
      : undefined,
  ])

  if (signal.aborted) {
    return
  }

  if (charts) {
    Object.assign(globalThis, { echarts: charts })
  }

  if (browserMounts.length) {
    const { default: createRuntime } =
      await import('@ui-builder/export-web-shared/assets/runtime/core.ts')

    if (signal.aborted) {
      return
    }

    const runtime = createRuntime()

    for (const { name, mount } of browserMounts) {
      runtime.register(name, mount)
    }

    signal.addEventListener('abort', runtime(root), { once: true })
  }

  for (const { key, mount } of extensionMounts) {
    const matches = root.querySelectorAll<HTMLElement>(`[data-builder-extension="${key}"]`)

    for (const instance of matches) {
      mount({ root: instance, signal })
    }
  }
}
