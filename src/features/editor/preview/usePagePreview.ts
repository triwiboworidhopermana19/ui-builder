import {
  nextTick,
  onMounted,
  onUnmounted,
  provide,
  shallowReactive,
  shallowRef,
  type Ref,
} from 'vue'
import { productParameter } from '@ui-builder/commerce/navigation'
import { pageRuntimeKey, type SearchTarget } from '@ui-builder/vue-runtime/page-runtime'
import {
  readPageArrival,
  writePageArrival,
  type ArrivalFilter,
  type PageArrival,
} from '@ui-builder/core/pageArrival'
import type { BuilderPage, BuilderProject } from '@ui-builder/project-preset'

const routeParameter = 'previewPage'

export function usePagePreview(
  project: Readonly<Ref<BuilderProject>>,
  page: Readonly<Ref<BuilderPage>>,
  preview: Ref<boolean>,
  selectPage: (id: string) => void,
  onPageShown: (collection?: string) => void,
  product: Ref<string | undefined>,
  findProductPage: (slug: string, preferredPageId?: string) => BuilderPage | undefined,
) {
  const searchTargets = shallowReactive(new Map<string, SearchTarget>())
  const arrivalFilter = shallowRef<ArrivalFilter>()
  let depth = 0

  let returnFocus:
    { url: string; pageId: string; trigger: HTMLElement; scrollY: number } | undefined

  function href(id: string, arrival?: PageArrival) {
    const destination = project.value.pages.find((page) => page.id === id)

    if (!destination) {
      return
    }

    const url = new URL(window.location.href)
    url.searchParams.delete(productParameter)
    url.searchParams.set(routeParameter, destination.slug)
    writePageArrival(url.searchParams, arrival)
    url.hash = ''

    return url.href
  }

  function applyArrival(arrival?: PageArrival) {
    if (!arrival?.filter) {
      arrivalFilter.value = undefined
    }

    void nextTick(() => {
      onPageShown(arrival?.collection)
      arrivalFilter.value = arrival?.filter && { ...arrival.filter }
    })
  }

  function show(id: string, arrival?: PageArrival) {
    product.value = undefined
    selectPage(id)
    preview.value = true
    applyArrival(arrival)
  }

  function pushRoute(url: string, state?: { builderProductOrigin: string }) {
    window.history.pushState(
      { ...window.history.state, ...state, builderPageDepth: ++depth },
      '',
      url,
    )
  }

  function navigate(id: string, arrival?: PageArrival) {
    const url = href(id, arrival)

    if (!url || url === window.location.href) {
      return
    }

    pushRoute(url)
    show(id, arrival)
  }

  function productHref(slug: string) {
    if (!findProductPage(slug, page.value.id)) {
      return
    }

    const url = new URL(window.location.href)
    url.searchParams.delete(routeParameter)
    writePageArrival(url.searchParams)
    url.searchParams.set(productParameter, slug)
    url.hash = ''

    return url.href
  }

  function showProduct(slug: string, preferredPageId?: string) {
    const destination = findProductPage(slug, preferredPageId)
    selectPage(destination?.id ?? project.value.homePageId)
    product.value = slug
    preview.value = true
  }

  function openProduct(slug: string, trigger: HTMLElement) {
    const url = productHref(slug)

    if (!preview.value || !url || url === window.location.href) {
      return
    }

    const origin = page.value.id
    if (!product.value) {
      returnFocus = {
        url: window.location.href,
        pageId: origin,
        trigger,
        scrollY: trigger.ownerDocument.defaultView?.scrollY ?? 0,
      }
    }

    pushRoute(url, { builderProductOrigin: origin })
    showProduct(slug, origin)
  }

  function closeProduct(collection?: string) {
    if (collection === undefined && depth > 0 && window.history.state?.builderProductOrigin) {
      window.history.back()

      return
    }

    navigate(page.value.id, { collection })
  }

  function back() {
    if (depth > 0) {
      window.history.back()
    } else {
      navigate(project.value.homePageId)
    }
  }

  function enter() {
    depth = 0
    const url = href(page.value.id)
    window.history.replaceState({ ...window.history.state, builderPageDepth: 0 }, '', url)
    show(page.value.id)
  }

  function exit() {
    const url = new URL(window.location.href)
    url.searchParams.delete(routeParameter)
    writePageArrival(url.searchParams)
    url.searchParams.delete(productParameter)
    window.history.replaceState({ ...window.history.state, builderPageDepth: 0 }, '', url)
    preview.value = false
    product.value = undefined
    arrivalFilter.value = undefined
    returnFocus = undefined
    depth = 0
  }

  function pause() {
    const url = window.location.href
    const state = window.history.state
    const previousDepth = depth
    const filter = arrivalFilter.value
    exit()

    return () => {
      window.history.replaceState(state, '', url)
      depth = previousDepth
      arrivalFilter.value = filter
      preview.value = true
    }
  }

  function restoreProductFocus(pageId?: string) {
    const previous = returnFocus

    if (
      !product.value ||
      previous?.url !== window.location.href ||
      previous.pageId !== pageId ||
      !previous.trigger.isConnected
    ) {
      return false
    }

    product.value = undefined
    void nextTick(() => {
      previous.trigger.focus({ preventScroll: true })
      previous.trigger.ownerDocument.defaultView?.scrollTo({
        top: previous.scrollY,
        behavior: 'instant',
      })
    })

    return true
  }

  function restore() {
    const parameters = new URL(window.location.href).searchParams
    const sluggedProduct = parameters.get(productParameter)
    depth = Number(window.history.state?.builderPageDepth) || 0

    if (sluggedProduct !== null) {
      showProduct(sluggedProduct, window.history.state?.builderProductOrigin)

      return
    }

    const slug = parameters.get(routeParameter)
    if (!slug) {
      product.value = undefined
      arrivalFilter.value = undefined
      preview.value = false
      depth = 0

      return
    }

    const page = project.value.pages.find((page) => page.slug === slug)

    if (restoreProductFocus(page?.id)) {
      return
    }

    show(page?.id ?? project.value.homePageId, page ? readPageArrival(parameters) : undefined)
  }

  onMounted(() => {
    restore()
    window.addEventListener('popstate', restore)
  })
  onUnmounted(() => window.removeEventListener('popstate', restore))
  provide(pageRuntimeKey, {
    preview,
    href,
    navigate,
    back,
    searchTargets,
    arrivalFilter,
    product,
    productHref,
    openProduct,
    closeProduct,
    isCurrent: (id) => page.value.id === id,
  })

  return { enter, exit, pause, closeProduct }
}
