import { browserInputs, readPageArrival } from './support.ts'
import { setSkeletonLoading } from './skeleton-loading.ts'
import { createDelegatedClick } from './private/delegated-click.ts'
import { createDebouncedSearch } from './private/debounced-search.ts'
import { createLifecycle } from './private/lifecycle.ts'
import type { CatalogFeature, RuntimeContext, RuntimeFeature } from './types.ts'

function pageParameters({ hash, search }: Location) {
  if (!hash.startsWith('#/')) {
    return new URLSearchParams(search)
  }

  const queryStart = hash.indexOf('?')

  return new URLSearchParams(queryStart < 0 ? '' : hash.slice(queryStart + 1))
}

function list<ElementType extends Element = HTMLElement>(element: ParentNode, query: string) {
  return [...element.querySelectorAll<ElementType>(query)]
}

function make<Tag extends keyof HTMLElementTagNameMap>(
  tag: Tag,
  text: string | number | null = '',
) {
  const node = document.createElement(tag)
  node.textContent = text === null ? '' : String(text)

  return node
}

function data<Value>(source: string | null | undefined, fallback: Value): Value {
  try {
    return (JSON.parse(source ?? '') as Value | null) ?? fallback
  } catch {
    return fallback
  }
}

/* Mount browser features for one page and release them when it is replaced. */
export default function createRuntime() {
  const features = new Map<string, RuntimeFeature>()

  function mount(root: HTMLElement) {
    const lifecycle = createLifecycle()
    const { signal, listen } = lifecycle
    const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)')
    const mounted = new Map<string, CatalogFeature | void>()
    const delegatedClick = createDelegatedClick(root, listen)

    const debouncedSearch = createDebouncedSearch({
      root,
      listen,
      signal,
      searchDelay: (value) => browserInputs.searchDelay(value),
    })

    const { filter: arrival, collection } = readPageArrival(pageParameters(location))

    const context: RuntimeContext = {
      root,
      signal,
      listen,
      list,
      make,
      data,
      reduceMotion,
      setSkeletonLoading,
      collection,
      arrival,
      arrivalFor: (id, key) => arrival?.target === id && arrival?.key === key,
      inputs: browserInputs,
      feature: (name) => mounted.get(name) ?? undefined,
      onClick: delegatedClick.onClick,
      onSearch: debouncedSearch.onSearch,
      cancelSearch: debouncedSearch.cancelSearch,
      closeSidebar,
      repeat: lifecycle.repeat,
    }

    try {
      for (const [name, initialize] of features) {
        mounted.set(name, initialize(context))
      }

      delegatedClick.attach()
      debouncedSearch.attach()
    } catch (error) {
      lifecycle.dispose()
      throw error
    }

    return lifecycle.dispose
  }

  return Object.assign(mount, {
    register(name: string, initialize: RuntimeFeature) {
      features.set(name, initialize)
    },
  })
}

function closeSidebar(sidebar: Element | null | undefined) {
  if (!sidebar || !sidebar.hasAttribute('data-open')) {
    return
  }

  sidebar.removeAttribute('data-open')
  const toggle = sidebar.querySelector<HTMLElement>('[data-drawer-toggle]')
  toggle?.setAttribute('aria-expanded', 'false')
  const drawer = sidebar.querySelector<HTMLDialogElement>('dialog[data-drawer-panel]')
  if (drawer?.open) {
    drawer.close()
    toggle?.focus({ preventScroll: true })
  }
}
