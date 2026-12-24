import { computed, nextTick, onBeforeUnmount, onMounted, ref, useTemplateRef, watch } from 'vue'
import type { Ref } from 'vue'

const zoomSteps = [0.1, 0.125, 0.25, 0.33, 0.5, 0.67, 0.75, 1, 1.25, 1.5, 2, 2.5, 3]
const zoomOutSteps = [...zoomSteps].reverse()
const maxZoom = zoomSteps[zoomSteps.length - 1]
const gutter = 16
const toolbarSpace = 60

interface CanvasViewportOptions {
  width: () => number
  height: () => number
  zoom: Ref<number | undefined>
  pan: Ref<{ x: number; y: number }>
}

export function useCanvasViewport({ width, height, zoom, pan }: CanvasViewportOptions) {
  const stage = useTemplateRef<HTMLElement>('stage')
  const freeRoamSurface = useTemplateRef<HTMLElement>('freeRoamSurface')
  const freeRoamButton = useTemplateRef<HTMLButtonElement>('freeRoamButton')
  const stageSize = ref({ width: 0, height: 0 })
  const freeRoam = ref(false)
  const pointer = ref<{ id: number; x: number; y: number }>()
  let gestureStartZoom: number | undefined
  let observer: ResizeObserver | undefined

  const center = computed(() => ({
    x: stageSize.value.width / 2,
    y: Math.max(0, stageSize.value.height - toolbarSpace) / 2,
  }))

  const fitScale = computed(() => {
    if (!stageSize.value.width || stageSize.value.height <= toolbarSpace) {
      return 1
    }

    return Math.max(
      0.01,
      Math.min(
        1,
        (stageSize.value.width - 2 * gutter) / width(),
        (stageSize.value.height - toolbarSpace - 2 * gutter) / height(),
      ),
    )
  })

  const minZoom = computed(() => Math.min(0.1, fitScale.value))
  const scale = computed(() => zoom.value ?? fitScale.value)

  const frameStyle = computed(() => ({
    width: `${width() * scale.value}px`,
    height: `${height() * scale.value}px`,
    transform: `translate(${center.value.x + pan.value.x - (width() * scale.value) / 2}px, ${center.value.y + pan.value.y - (height() * scale.value) / 2}px)`,
  }))

  onMounted(() => {
    const element = stage.value

    if (!element) {
      return
    }

    const measure = () => {
      stageSize.value = { width: element.clientWidth, height: element.clientHeight }
    }

    measure()
    observer = new ResizeObserver(measure)
    observer.observe(element)
  })

  onBeforeUnmount(() => observer?.disconnect())

  function fitCanvas() {
    zoom.value = undefined
    pan.value = { x: 0, y: 0 }
  }

  function zoomAt(nextScale: number, x = center.value.x, y = center.value.y) {
    const next = Math.min(maxZoom, Math.max(minZoom.value, nextScale))

    if (next === scale.value) {
      return
    }

    const ratio = next / scale.value
    const dx = x - center.value.x
    const dy = y - center.value.y
    pan.value = { x: dx - (dx - pan.value.x) * ratio, y: dy - (dy - pan.value.y) * ratio }
    zoom.value = next
  }

  function stepZoom(direction: 'in' | 'out') {
    const next =
      direction === 'in'
        ? (zoomSteps.find((step) => step > scale.value + 0.0001) ?? maxZoom)
        : (zoomOutSteps.find((step) => step < scale.value - 0.0001) ?? minZoom.value)
    zoomAt(next)
  }

  function moveCamera(dx: number, dy: number) {
    if (!dx && !dy) {
      return
    }

    zoom.value ??= scale.value
    pan.value = { x: pan.value.x + dx, y: pan.value.y + dy }
  }

  async function toggleFreeRoam() {
    freeRoam.value = !freeRoam.value
    pointer.value = undefined
    gestureStartZoom = undefined
    await nextTick()

    if (freeRoam.value) {
      freeRoamSurface.value?.focus({ preventScroll: true })
    } else {
      freeRoamButton.value?.focus({ preventScroll: true })
    }
  }

  function zoomAtPointer(next: number, clientX: number, clientY: number) {
    const bounds = stage.value?.getBoundingClientRect()
    if (bounds && Number.isFinite(clientX) && Number.isFinite(clientY)) {
      zoomAt(next, clientX - bounds.left, clientY - bounds.top)
    } else {
      zoomAt(next)
    }
  }

  function navigateWheel(event: WheelEvent) {
    event.preventDefault()

    if (gestureStartZoom !== undefined) {
      return
    }

    let units = 1

    if (event.deltaMode === 1) {
      units = 16
    } else if (event.deltaMode === 2) {
      units = stageSize.value.height
    }

    if (event.ctrlKey || event.metaKey) {
      zoomAtPointer(
        scale.value * Math.exp(-event.deltaY * units * 0.01),
        event.clientX,
        event.clientY,
      )
    } else {
      moveCamera(-event.deltaX * units, -event.deltaY * units)
    }
  }

  function startGesture(event: Event) {
    event.preventDefault()
    gestureStartZoom = scale.value
  }

  function changeGesture(event: Event) {
    event.preventDefault()
    const {
      scale: factor,
      clientX,
      clientY,
    } = event as Event & {
      scale: number
      clientX: number
      clientY: number
    }
    if (gestureStartZoom !== undefined && Number.isFinite(factor) && factor > 0) {
      zoomAtPointer(gestureStartZoom * factor, clientX, clientY)
    }
  }

  function endGesture(event: Event) {
    event.preventDefault()
    gestureStartZoom = undefined
  }

  function startPan(event: PointerEvent) {
    if (event.button !== 0 || pointer.value) {
      return
    }

    pointer.value = { id: event.pointerId, x: event.clientX, y: event.clientY }
    const target = event.currentTarget as HTMLElement
    target.setPointerCapture(event.pointerId)
  }

  function dragPan(event: PointerEvent) {
    const position = pointer.value

    if (!position || position.id !== event.pointerId) {
      return
    }

    moveCamera(event.clientX - position.x, event.clientY - position.y)
    pointer.value = { id: position.id, x: event.clientX, y: event.clientY }
  }

  function endPan(event: PointerEvent) {
    if (event.pointerId === pointer.value?.id) {
      pointer.value = undefined
    }
  }

  function navigateByKey(event: KeyboardEvent) {
    const step = event.shiftKey ? 120 : 40

    const actions: Record<string, () => void> = {
      ArrowLeft: () => moveCamera(step, 0),
      ArrowRight: () => moveCamera(-step, 0),
      ArrowUp: () => moveCamera(0, step),
      ArrowDown: () => moveCamera(0, -step),
      '+': () => stepZoom('in'),
      '=': () => stepZoom('in'),
      '-': () => stepZoom('out'),
      '0': fitCanvas,
    }

    const action = Object.hasOwn(actions, event.key) ? actions[event.key] : undefined

    if (!action || event.ctrlKey || event.metaKey || event.altKey) {
      return
    }

    event.preventDefault()
    action()
  }

  function exitFreeRoam(event: KeyboardEvent) {
    if (!freeRoam.value) {
      return
    }

    event.preventDefault()
    void toggleFreeRoam()
  }

  watch([width, height], () => (pan.value = { x: 0, y: 0 }))

  return {
    stage,
    freeRoamSurface,
    freeRoamButton,
    freeRoam,
    pointer,
    maxZoom,
    minZoom,
    scale,
    frameStyle,
    fitCanvas,
    stepZoom,
    toggleFreeRoam,
    navigateWheel,
    startGesture,
    changeGesture,
    endGesture,
    startPan,
    dragPan,
    endPan,
    navigateByKey,
    exitFreeRoam,
  }
}
