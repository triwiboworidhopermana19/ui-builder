import { shallowRef, watch, type CSSProperties, type Ref } from 'vue'

type SpotlightOptions = {
  workspace: Readonly<Ref<HTMLElement | null>>
  frame: Readonly<Ref<HTMLIFrameElement | null>>
  card: Readonly<Ref<HTMLElement | null>>
  active: Readonly<Ref<boolean>>
}

type Bounds = { left: number; top: number; width: number; height: number }
type Edges = { left: number; top: number; right: number; bottom: number }

const guideMarker = '[data-guide-highlight], [data-library-highlight]'
const spotlightPadding = 5
const cardMargin = 12
const minScrollableCardHeight = 96
const clippingOverflow = new Set(['auto', 'scroll', 'hidden', 'clip'])

function clipToContainers(element: Element, edges: Edges) {
  const view = element.ownerDocument.defaultView

  for (
    let container = element.parentElement;
    view && container;
    container = container.parentElement
  ) {
    const style = view.getComputedStyle(container)
    const rect = container.getBoundingClientRect()
    const left = rect.left + container.clientLeft
    const top = rect.top + container.clientTop

    if (clippingOverflow.has(style.overflowX)) {
      edges.left = Math.max(edges.left, left)
      edges.right = Math.min(edges.right, left + container.clientWidth)
    }
    if (clippingOverflow.has(style.overflowY)) {
      edges.top = Math.max(edges.top, top)
      edges.bottom = Math.min(edges.bottom, top + container.clientHeight)
    }
    if (container.matches(':modal')) {
      break
    }
  }
}

function visibleBounds(element: Element, frame: HTMLIFrameElement): Bounds | undefined {
  const bounds = element.getBoundingClientRect()
  const edges = {
    left: Math.max(0, bounds.left),
    top: Math.max(0, bounds.top),
    right: Math.min(frame.clientWidth, bounds.right),
    bottom: Math.min(frame.clientHeight, bounds.bottom),
  }
  if (!element.matches(':modal')) {
    clipToContainers(element, edges)
  }
  const { left, top, right, bottom } = edges
  const width = right - left
  const height = bottom - top

  if (width <= 0 || height <= 0 || width < bounds.width / 2 || height < bounds.height / 2) {
    return
  }

  const hit = element.ownerDocument.elementFromPoint(left + width / 2, top + height / 2)

  if (element.contains(hit)) {
    return { left, top, width, height }
  }
}

function spotlightBounds(bounds: Bounds, frame: HTMLIFrameElement, workspace: HTMLElement) {
  const surface = workspace.getBoundingClientRect()
  const viewport = frame.getBoundingClientRect()
  const x = viewport.left - surface.left + frame.clientLeft + bounds.left
  const y = viewport.top - surface.top + frame.clientTop + bounds.top
  const left = Math.max(0, x - spotlightPadding)
  const top = Math.max(0, y - spotlightPadding)
  const right = Math.min(workspace.clientWidth, x + bounds.width + spotlightPadding)
  const bottom = Math.min(workspace.clientHeight, y + bounds.height + spotlightPadding)

  return { left, top, width: right - left, height: bottom - top }
}

function placeCard(
  hole: Bounds,
  card: HTMLElement,
  workspace: HTMLElement,
  keepClear = false,
): CSSProperties | undefined {
  const { width, height } = card.getBoundingClientRect()
  const maxLeft = Math.max(cardMargin, workspace.clientWidth - width - cardMargin)
  const maxTop = Math.max(cardMargin, workspace.clientHeight - height - cardMargin)
  const right = hole.left + hole.width + cardMargin
  const left = hole.left - width - cardMargin
  const below = hole.top + hole.height + cardMargin
  const above = hole.top - height - cardMargin
  let x = hole.left + (hole.width - width) / 2
  let y = below
  let verticalSpace: number | undefined

  if (right <= maxLeft || left >= cardMargin) {
    x = right <= maxLeft ? right : left
    y = hole.top
  } else if (keepClear) {
    const spaceAbove = hole.top - 2 * cardMargin
    const spaceBelow = workspace.clientHeight - below - cardMargin
    const placeBelow = spaceBelow >= height || spaceBelow >= spaceAbove
    verticalSpace = placeBelow ? spaceBelow : spaceAbove
    if (verticalSpace < minScrollableCardHeight) {
      return
    }

    y = placeBelow ? below : hole.top - cardMargin - Math.min(height, verticalSpace)
  } else if (below > maxTop && (above >= cardMargin || hole.top > workspace.clientHeight - below)) {
    y = above
  }

  const top = verticalSpace === undefined ? Math.min(maxTop, y) : y

  return {
    left: `${Math.min(maxLeft, Math.max(cardMargin, x))}px`,
    top: `${Math.max(cardMargin, top)}px`,
    right: 'auto',
    bottom: 'auto',
    ...(verticalSpace !== undefined && {
      maxHeight: `${verticalSpace}px`,
      overflowY: 'auto',
      overscrollBehavior: 'contain',
      gridTemplateRows: 'auto auto auto auto',
    }),
  }
}

export function useWalkthroughSpotlight({ workspace, frame, card, active }: SpotlightOptions) {
  const spotlightStyle = shallowRef<CSSProperties>()
  const cardStyle = shallowRef<CSSProperties>()
  let tracked: Element | null = null
  let schedule: (() => void) | undefined

  function clearStyles() {
    spotlightStyle.value = undefined
    cardStyle.value = undefined
  }

  function reacquire() {
    tracked = null
    schedule?.()
  }

  watch(
    [workspace, frame, card, active],
    ([surface, viewport, callout, isActive], _, onCleanup) => {
      const host = surface?.ownerDocument.defaultView

      if (!surface || !viewport || !isActive || !host) {
        clearStyles()
        return
      }

      let editor: Document | null = null
      let editorListeners: AbortController | undefined
      let observedTarget: Element | null = null
      let pending: number | undefined
      const listeners = new AbortController()

      const observeTarget = (target: Element | null) => {
        if (observedTarget === target) {
          return
        }

        if (observedTarget) {
          resize.unobserve(observedTarget)
        }
        if (target) {
          resize.observe(target)
        }
        observedTarget = target
      }

      const update = () => {
        pending = undefined
        const modal =
          editor?.activeElement?.closest('dialog:modal') ?? editor?.querySelector('dialog:modal')
        const modalBounds = modal && visibleBounds(modal, viewport)
        const modalAnchor = modalBounds && spotlightBounds(modalBounds, viewport, surface)
        const modalCard =
          callout && modalAnchor ? placeCard(modalAnchor, callout, surface, true) : undefined
        const focused = editor?.activeElement?.closest(guideMarker)
        const markers = editor?.querySelectorAll(guideMarker) ?? []
        const candidates = new Set([focused, ...markers, tracked])

        for (const candidate of candidates) {
          if (!candidate?.isConnected) {
            continue
          }

          const bounds = visibleBounds(candidate, viewport)

          if (!bounds) {
            continue
          }

          observeTarget(modal ?? candidate)
          tracked = candidate
          const hole = spotlightBounds(bounds, viewport, surface)
          spotlightStyle.value = {
            left: `${hole.left}px`,
            top: `${hole.top}px`,
            width: `${hole.width}px`,
            height: `${hole.height}px`,
          }
          cardStyle.value = modalCard ?? (callout ? placeCard(hole, callout, surface) : undefined)
          return
        }

        observeTarget(modal ?? null)
        spotlightStyle.value = undefined
        cardStyle.value = modalCard
      }

      const requestUpdate = () => {
        pending ??= host.requestAnimationFrame(update)
      }

      const resize = new ResizeObserver(requestUpdate)
      const mutation = new MutationObserver(requestUpdate)

      const connectEditor = () => {
        const nextEditor = viewport.contentDocument

        if (editor !== nextEditor) {
          editorListeners?.abort()
          mutation.disconnect()
          tracked = null
          editor = nextEditor

          if (editor) {
            editorListeners = new AbortController()
            const { signal } = editorListeners
            const events = ['scroll', 'focusin', 'focusout', 'transitionend'] as const

            for (const event of events) {
              editor.addEventListener(event, requestUpdate, { capture: true, signal })
            }

            mutation.observe(editor, {
              subtree: true,
              childList: true,
              attributes: true,
              attributeFilter: [
                'data-guide-highlight',
                'data-library-highlight',
                'class',
                'style',
                'open',
                'hidden',
              ],
            })
          }
        }

        requestUpdate()
      }

      resize.observe(surface)
      resize.observe(viewport)
      if (callout) {
        resize.observe(callout)
      }

      viewport.addEventListener('load', connectEditor, { signal: listeners.signal })
      schedule = requestUpdate
      connectEditor()

      onCleanup(() => {
        listeners.abort()
        editorListeners?.abort()
        mutation.disconnect()
        resize.disconnect()
        schedule = undefined
        tracked = null

        if (pending !== undefined) {
          host.cancelAnimationFrame(pending)
        }
      })
    },
    { immediate: true, flush: 'post' },
  )

  return { spotlightStyle, cardStyle, reacquire }
}
