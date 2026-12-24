interface SkeletonState {
  overlay: HTMLSpanElement
  blocked: Map<Element, { inert: boolean; hidden: string | null }>
  previousBusy: string | null
  addedTabIndex: boolean
  observer: ResizeObserver
  mutations: MutationObserver
}

const loadingContainers = new WeakMap<HTMLElement, SkeletonState>()

function partBounds(container: HTMLElement, overlay: HTMLElement) {
  const parts = [...container.querySelectorAll<HTMLElement>('[data-skeleton-part]')].filter(
    (part) => part.parentElement?.closest('[data-skeleton-part], [data-skeleton]') === container,
  )

  const bounds = overlay.getBoundingClientRect()
  const scaleX = bounds.width / overlay.clientWidth || 1
  const scaleY = bounds.height / overlay.clientHeight || 1

  return parts.flatMap((part) => {
    const closed = part.closest('details:not([open])')

    if (closed && part.closest('summary')?.parentElement !== closed) {
      return []
    }

    const rect = part.getBoundingClientRect()
    const left = Math.max(0, rect.left - bounds.left)
    const top = Math.max(0, rect.top - bounds.top)
    const width = Math.min(rect.right, bounds.right) - bounds.left - left
    const height = Math.min(rect.bottom, bounds.bottom) - bounds.top - top

    if (width < 1 || height < 1) {
      return []
    }

    return [
      {
        left: left / scaleX,
        top: top / scaleY,
        width: width / scaleX,
        height: height / scaleY,
        kind: part.dataset.skeletonPart,
      },
    ]
  })
}

function drawSkeleton(container: HTMLElement, overlay: HTMLElement) {
  const shapes = partBounds(container, overlay)
  overlay.replaceChildren()

  for (const { left, top, width, height, kind } of shapes) {
    const shape = container.ownerDocument.createElement('span')
    shape.dataset.skeletonShape = kind ?? ''
    Object.assign(shape.style, {
      left: `${left}px`,
      top: `${top}px`,
      width: `${width}px`,
      height: `${height}px`,
    })
    overlay.append(shape)
  }
}

function blockContent(container: HTMLElement, state: SkeletonState) {
  for (const child of container.children) {
    if (child === state.overlay || state.blocked.has(child)) {
      continue
    }

    state.blocked.set(child, {
      inert: child.hasAttribute('inert'),
      hidden: child.getAttribute('aria-hidden'),
    })
    child.setAttribute('inert', '')
    child.setAttribute('aria-hidden', 'true')
  }
}

function startLoading(container: HTMLElement) {
  const document = container.ownerDocument
  const view = document.defaultView

  if (!view) {
    return
  }

  const overlay = document.createElement('span')
  overlay.setAttribute('aria-hidden', 'true')
  overlay.dataset.skeletonOverlay = ''
  const redraw = () => drawSkeleton(container, overlay)

  const state: SkeletonState = {
    overlay,
    blocked: new Map(),
    previousBusy: container.getAttribute('aria-busy'),
    addedTabIndex: false,
    observer: new view.ResizeObserver(redraw),
    mutations: new view.MutationObserver(() => {
      blockContent(container, state)
      redraw()
    }),
  }
  if (document.activeElement !== container && container.contains(document.activeElement)) {
    state.addedTabIndex = !container.hasAttribute('tabindex')

    if (state.addedTabIndex) {
      container.tabIndex = -1
    }

    container.focus({ preventScroll: true })
  }
  if (view.getComputedStyle(container).position === 'static') {
    container.dataset.skeletonPosition = ''
  }

  loadingContainers.set(container, state)
  container.setAttribute('aria-busy', 'true')
  container.dataset.skeletonActive = ''
  container.append(overlay)
  blockContent(container, state)
  state.observer.observe(container)

  for (const part of container.querySelectorAll('[data-skeleton-part]')) {
    state.observer.observe(part)
  }

  state.mutations.observe(container, { childList: true })
  redraw()
}

function stopLoading(container: HTMLElement, state: SkeletonState) {
  state.observer.disconnect()
  state.mutations.disconnect()
  state.overlay.remove()

  for (const [child, { inert, hidden }] of state.blocked) {
    if (!inert) {
      child.removeAttribute('inert')
    }
    if (hidden === null) {
      child.removeAttribute('aria-hidden')
    } else {
      child.setAttribute('aria-hidden', hidden)
    }
  }

  if (state.addedTabIndex) {
    container.removeAttribute('tabindex')
  }
  if (state.previousBusy === null) {
    container.removeAttribute('aria-busy')
  } else {
    container.setAttribute('aria-busy', state.previousBusy)
  }

  delete container.dataset.skeletonPosition
  delete container.dataset.skeletonActive
  loadingContainers.delete(container)
}

/** Show or clear the skeleton on an authored container. */
export function setSkeletonLoading(container: HTMLElement, loading: boolean): void {
  const state = loadingContainers.get(container)

  if (loading && !state && container.hasAttribute('data-skeleton')) {
    startLoading(container)
  }
  if (!loading && state) {
    stopLoading(container, state)
  }
}
