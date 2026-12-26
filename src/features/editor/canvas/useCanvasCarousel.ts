import { computed, ref, useId, watch, type Ref } from 'vue'
import { mobileStackMaxWidth, type ContainerProps } from '@ui-builder/project-preset/containerStyle'
import { findLayoutNode, type LayoutNode } from '@ui-builder/core/layout'

interface CanvasCarouselProps {
  nodes: LayoutNode[]
  viewportWidth: number
  preview?: boolean
  containerStyle?: ContainerProps
  selectedId?: string
}

const autoplayIntervalMs = 5000
const minimumSwipeDistance = 45
const swipeHorizontalRatio = 1.4

function carouselSlideStep(viewport: HTMLElement) {
  const slides = viewport.firstElementChild?.children

  if (!slides || slides.length < 2) {
    return 0
  }

  return slides[1].getBoundingClientRect().left - slides[0].getBoundingClientRect().left
}

function swipeDirection(deltaX: number, deltaY: number, minimum = minimumSwipeDistance) {
  if (Math.abs(deltaX) < Math.max(minimum, Math.abs(deltaY) * swipeHorizontalRatio)) {
    return 0
  }

  return deltaX < 0 ? 1 : -1
}

function mouseSwipeEvents(move: (direction: -1 | 1) => void) {
  let origin: { id: number; x: number; y: number } | undefined

  const reset = () => {
    origin = undefined
  }

  return {
    pointerdown(event: PointerEvent) {
      if (event.pointerType !== 'mouse' || event.button !== 0) {
        return
      }
      if ((event.target as Element | null)?.closest('[data-drag-node]')) {
        return
      }

      origin = { id: event.pointerId, x: event.clientX, y: event.clientY }
    },
    pointermove(event: PointerEvent) {
      if (origin?.id !== event.pointerId) {
        return
      }

      const viewport = event.currentTarget as HTMLElement
      if (swipeDirection(event.clientX - origin.x, event.clientY - origin.y, 8)) {
        event.preventDefault()
        viewport.setPointerCapture(event.pointerId)
      }
    },
    pointerup(event: PointerEvent) {
      if (origin?.id !== event.pointerId) {
        return
      }

      const direction = swipeDirection(event.clientX - origin.x, event.clientY - origin.y)
      reset()

      if (direction) {
        move(direction)
      }
    },
    pointerleave: reset,
    pointercancel: reset,
    lostpointercapture: reset,
    dragstart(event: DragEvent) {
      if (origin) {
        event.preventDefault()
      }
    },
  }
}

function positionLeavingSlide(element: Element) {
  const slide = element as HTMLElement
  slide.style.left = `${slide.offsetLeft}px`
  slide.style.top = `${slide.offsetTop}px`
  slide.style.width = `${slide.offsetWidth}px`
  slide.style.height = `${slide.offsetHeight}px`
  slide.inert = true
}

export function useCanvasCarousel(
  props: Readonly<CanvasCarouselProps>,
  viewportElement: Readonly<Ref<HTMLElement | null>>,
  selectSlide: (id: string) => void,
) {
  const carousel = computed(() => props.containerStyle?.layout === 'carousel')
  const editingCarousel = computed(() => carousel.value && !props.preview)
  const previewCarousel = computed(() => carousel.value && Boolean(props.preview))
  const mobile = computed(() => props.viewportWidth <= mobileStackMaxWidth)
  const tablet = computed(() => props.viewportWidth < 1024)
  const carouselLabel = computed(() => props.containerStyle?.text || 'Featured slides')
  const carouselId = useId()

  const swipeTabletColumns = computed(() => {
    const viewport = viewportElement.value
    const style = viewport?.ownerDocument.defaultView?.getComputedStyle(viewport)
    const columns = Number(style?.getPropertyValue('--carousel-swipe-tablet-columns'))

    return Number.isInteger(columns) && columns > 0 ? columns : undefined
  })
  const swipeNavigation = computed(
    () => carousel.value && tablet.value && !!swipeTabletColumns.value,
  )

  const slidesPerView = computed(() => {
    const columns = props.containerStyle?.carouselColumns ?? 1
    let maximum: number = columns

    if (mobile.value) {
      maximum = 1
    } else if (tablet.value) {
      maximum = swipeTabletColumns.value ?? 2
    }

    return Math.max(1, Math.min(columns, maximum, props.nodes.length))
  })

  const multiSlideCarousel = computed(() => (props.containerStyle?.carouselColumns ?? 1) > 1)
  const editingTrack = computed(
    () => editingCarousel.value && (multiSlideCarousel.value || swipeNavigation.value),
  )
  const singleSlideEditor = computed(() => editingCarousel.value && !editingTrack.value)
  const carouselPages = computed(() => Math.max(1, props.nodes.length - slidesPerView.value + 1))
  // Keep the whole slider in one grid row, even at breakpoints that show one card.
  const slidingTrack = computed(
    () => previewCarousel.value && (multiSlideCarousel.value || swipeNavigation.value),
  )
  const carouselTrack = computed(() => editingTrack.value || slidingTrack.value)
  const nativePreview = computed(
    () => slidingTrack.value && (mobile.value || swipeNavigation.value),
  )
  const scrollingTrack = computed(() => editingTrack.value || nativePreview.value)

  const activeSlide = ref(0)
  const editorSlideId = ref<string>()
  const editorPage = ref(0)

  const selectedSlide = computed(() => {
    const id = props.selectedId

    if (!editingCarousel.value || !id) {
      return
    }

    return props.nodes.find(
      (slide) =>
        slide.id === id || (slide.type === 'container' && findLayoutNode(slide.children, id)),
    )
  })

  function syncScrollPage(event: Event) {
    if (!scrollingTrack.value) {
      return
    }

    const viewport = event.currentTarget as HTMLElement
    const step = carouselSlideStep(viewport)
    const end = viewport.scrollWidth - viewport.clientWidth
    const reachedEnd = end > 0 && viewport.scrollLeft >= end - 1

    let page = 0

    if (reachedEnd) {
      page = carouselPages.value - 1
    } else if (step) {
      page = Math.max(0, Math.min(carouselPages.value - 1, Math.round(viewport.scrollLeft / step)))
    }

    if (editingTrack.value) {
      editorPage.value = page
    } else {
      activeSlide.value = page
    }
  }

  function scrollToTrackPage(page: number) {
    const viewport = viewportElement.value

    if (!viewport) {
      return
    }
    if (editingTrack.value) {
      editorPage.value = page
    }

    viewport.scrollLeft = page * carouselSlideStep(viewport)
  }

  const carouselPage = computed({
    get: () => {
      if (editingTrack.value) {
        return Math.min(editorPage.value, carouselPages.value - 1)
      }
      if (editingCarousel.value) {
        const id = selectedSlide.value?.id ?? editorSlideId.value

        return Math.max(
          0,
          props.nodes.findIndex((slide) => slide.id === id),
        )
      }

      return Math.min(activeSlide.value, carouselPages.value - 1)
    },
    set: (page: number) => {
      if (editingTrack.value) {
        scrollToTrackPage(page)
      } else if (editingCarousel.value) {
        const slide = props.nodes[page]

        if (!slide) {
          return
        }

        editorSlideId.value = slide.id

        if (selectedSlide.value) {
          selectSlide(slide.id)
        }
      } else {
        activeSlide.value = page

        if (nativePreview.value) {
          scrollToTrackPage(page)
        }
      }
    },
  })

  watch(
    [selectedSlide, editingTrack, slidesPerView, viewportElement],
    ([slide, track]) => {
      if (!slide) {
        return
      }

      editorSlideId.value = slide.id

      if (!track) {
        return
      }

      const index = props.nodes.indexOf(slide)
      const first = carouselPage.value

      if (index < first) {
        scrollToTrackPage(index)
      } else if (index >= first + slidesPerView.value) {
        scrollToTrackPage(index - slidesPerView.value + 1)
      }
    },
    { immediate: true, flush: 'post' },
  )

  watch(
    [nativePreview, slidesPerView, viewportElement],
    ([enabled]) => {
      if (enabled) {
        scrollToTrackPage(carouselPage.value)
      }
    },
    { flush: 'post' },
  )

  const autoplay = computed(() =>
    Boolean(
      previewCarousel.value &&
      !swipeNavigation.value &&
      props.containerStyle?.carouselAutoplay &&
      carouselPages.value > 1,
    ),
  )

  const autoplayPaused = ref(false)
  const carouselHovered = ref(false)
  let autoplayDirection = 1

  watch(
    autoplay,
    (enabled, _, onCleanup) => {
      autoplayPaused.value = false
      carouselHovered.value = false

      if (!enabled) {
        return
      }

      const motion = window.matchMedia('(prefers-reduced-motion: reduce)')

      function pauseForReducedMotion() {
        if (motion.matches) {
          autoplayPaused.value = true
        }
      }

      pauseForReducedMotion()
      motion.addEventListener('change', pauseForReducedMotion)
      onCleanup(() => motion.removeEventListener('change', pauseForReducedMotion))
    },
    { immediate: true },
  )
  watch(
    [autoplay, autoplayPaused, carouselHovered, carouselPage, carouselPages],
    ([enabled, paused, hovered, page, pages], _, onCleanup) => {
      if (!enabled || paused || hovered) {
        return
      }

      const timer = window.setTimeout(() => {
        if (!slidingTrack.value) {
          carouselPage.value = (page + 1) % pages

          return
        }
        if (page === 0) {
          autoplayDirection = 1
        }
        if (page === pages - 1) {
          autoplayDirection = -1
        }

        carouselPage.value = page + autoplayDirection
      }, autoplayIntervalMs)
      onCleanup(() => window.clearTimeout(timer))
    },
    { immediate: true },
  )

  function pauseAutoplay() {
    if (autoplay.value) {
      autoplayPaused.value = true
    }
  }

  function moveBySwipe(direction: -1 | 1) {
    pauseAutoplay()
    const pages = carouselPages.value
    const nextPage = carouselPage.value + direction
    carouselPage.value = carouselTrack.value
      ? Math.max(0, Math.min(pages - 1, nextPage))
      : (nextPage + pages) % pages
  }

  const mouseEvents = mouseSwipeEvents(moveBySwipe)

  function navigateTrack(event: KeyboardEvent) {
    if (event.target !== event.currentTarget) {
      return
    }

    switch (event.key) {
      case 'ArrowLeft':
      case 'ArrowRight':
        moveBySwipe(event.key === 'ArrowLeft' ? -1 : 1)
        break
      case 'Home':
      case 'End':
        carouselPage.value = event.key === 'Home' ? 0 : carouselPages.value - 1
        break
      default:
        return
    }

    event.preventDefault()
  }

  const carouselViewportEvents = computed(() => {
    if (!scrollingTrack.value || carouselPages.value < 2) {
      return {}
    }

    if (swipeNavigation.value) {
      return { ...mouseEvents, keydown: navigateTrack }
    }

    return mobile.value ? mouseEvents : {}
  })

  let swipeOrigin: { x: number; y: number } | undefined

  const carouselEvents = computed(() => {
    if (!previewCarousel.value || carouselPages.value < 2) {
      return {}
    }

    return {
      focusin: pauseAutoplay,
      pointerenter(event: PointerEvent) {
        if (event.pointerType === 'mouse') {
          carouselHovered.value = true
        }
      },
      pointerleave() {
        carouselHovered.value = false
      },
      wheel(event: WheelEvent) {
        if (nativePreview.value && Math.abs(event.deltaX) > Math.abs(event.deltaY)) {
          pauseAutoplay()
        }
      },
      touchstart(event: TouchEvent) {
        if (nativePreview.value) {
          pauseAutoplay()

          return
        }

        const touch = event.touches[0]
        swipeOrigin =
          event.touches.length === 1 && touch ? { x: touch.clientX, y: touch.clientY } : undefined
      },
      touchcancel() {
        swipeOrigin = undefined
      },
      touchend(event: TouchEvent) {
        const touch = event.changedTouches[0]

        if (!swipeOrigin || !touch) {
          return
        }

        const deltaX = touch.clientX - swipeOrigin.x
        const deltaY = touch.clientY - swipeOrigin.y
        swipeOrigin = undefined
        const direction = swipeDirection(deltaX, deltaY)

        if (direction) {
          moveBySwipe(direction)
        }
      },
    }
  })

  const carouselSlides = computed(() =>
    carouselTrack.value
      ? props.nodes
      : props.nodes.slice(carouselPage.value, carouselPage.value + slidesPerView.value),
  )

  const singleSlideIndex = computed(() =>
    singleSlideEditor.value && props.nodes.length ? carouselPage.value : undefined,
  )

  const slideTransition = computed(() =>
    previewCarousel.value && !slidingTrack.value
      ? { tag: 'div', name: 'carousel-slide', onBeforeLeave: positionLeavingSlide }
      : undefined,
  )

  const carouselStyle = computed(() => {
    const style = props.containerStyle

    if (!carousel.value || !style) {
      return
    }

    const columns = slidesPerView.value
    if (!carouselTrack.value) {
      return { gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))` }
    }

    const step = carouselPage.value / columns
    const trackGap = style.gap * (columns - 1)
    const overflowPeek = editingTrack.value && carouselPages.value > 1 ? style.gap + 24 : 0

    return {
      gridAutoColumns: `calc((100% - ${trackGap + overflowPeek}px) / ${columns})`,
      transform:
        slidingTrack.value && !nativePreview.value
          ? `translateX(calc(${-step * 100}% + ${step * (2 * style.padding - style.gap)}px))`
          : undefined,
    }
  })

  function isInactiveSlide(index: number) {
    return (
      slidingTrack.value &&
      (index < carouselPage.value || index >= carouselPage.value + slidesPerView.value)
    )
  }

  return {
    carousel,
    carouselEvents,
    carouselId,
    carouselLabel,
    carouselPage,
    carouselPages,
    carouselSlides,
    carouselStyle,
    carouselTrack,
    carouselViewportEvents,
    autoplay,
    autoplayPaused,
    editingCarousel,
    editingTrack,
    isInactiveSlide,
    pauseAutoplay,
    previewCarousel,
    scrollingTrack,
    swipeNavigation,
    singleSlideIndex,
    slideTransition,
    slidesPerView,
    syncScrollPage,
  }
}
