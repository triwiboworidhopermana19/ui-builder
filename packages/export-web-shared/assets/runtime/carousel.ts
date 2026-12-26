import type { RuntimeContext } from './types.ts'

function listenForMouseSwipe(
  strip: HTMLElement,
  listen: RuntimeContext['listen'],
  canMove: () => boolean,
  move: (step: -1 | 1) => void,
) {
  let origin: { pointerId: number; x: number; y: number } | undefined

  const reset = () => {
    origin = undefined
  }

  listen(strip, 'pointerdown', (event) => {
    if (event.pointerType === 'mouse' && event.button === 0 && canMove()) {
      origin = { pointerId: event.pointerId, x: event.clientX, y: event.clientY }
    }
  })
  listen(strip, 'pointermove', (event) => {
    if (origin?.pointerId !== event.pointerId) {
      return
    }

    const dx = event.clientX - origin.x
    const dy = event.clientY - origin.y
    if (Math.abs(dx) >= Math.max(8, Math.abs(dy) * 1.4)) {
      event.preventDefault()
      strip.setPointerCapture(event.pointerId)
    }
  })
  listen(strip, 'pointerup', (event) => {
    if (origin?.pointerId !== event.pointerId) {
      return
    }

    const dx = event.clientX - origin.x
    const dy = event.clientY - origin.y
    reset()

    if (Math.abs(dx) >= Math.max(45, Math.abs(dy) * 1.4)) {
      move(dx < 0 ? 1 : -1)
    }
  })
  listen(strip, 'pointerleave', reset)
  listen(strip, 'pointercancel', reset)
  listen(strip, 'lostpointercapture', reset)
  listen(strip, 'dragstart', (event) => {
    if (origin) {
      event.preventDefault()
    }
  })
}

/* Responsive carousel controls and autoplay. */
export default function mountCarousel({
  root,
  signal,
  listen,
  list,
  make,
  reduceMotion,
  repeat,
  inputs,
}: RuntimeContext) {
  function mountCarouselControls(carousel: HTMLElement) {
    const strip = carousel.querySelector<HTMLElement>('[data-carousel-strip]')

    if (!strip) {
      return
    }

    const count = carousel.querySelector('[data-carousel-count]')
    const pages = carousel.querySelector<HTMLElement>('[data-carousel-pages]')
    const toggle = carousel.querySelector('[data-carousel-toggle]')

    const controls = list<HTMLButtonElement>(carousel, '[data-carousel-step]').map((button) => ({
      button,
      step: inputs.step(button.dataset.carouselStep),
    }))

    const maxColumns = inputs.carouselColumns(carousel.dataset.columns)
    const swipeTabletColumns = Number(
      getComputedStyle(strip).getPropertyValue('--carousel-swipe-tablet-columns'),
    )
    const hasSwipeNavigation = Number.isInteger(swipeTabletColumns) && swipeTabletColumns > 0
    const swipeNavigation = () => hasSwipeNavigation && innerWidth < 1024
    let index = 0
    let paused = reduceMotion.matches
    let columns = 1

    const stepSize = () => {
      const [first, second] = strip.children

      const distance =
        first instanceof HTMLElement && second instanceof HTMLElement
          ? second.offsetLeft - first.offsetLeft
          : 0

      return distance || strip.clientWidth || 1
    }

    const last = () => Math.max(0, strip.children.length - columns)

    let announcementTimer: number | undefined

    function announcePosition() {
      const text =
        columns > 1 && swipeNavigation()
          ? `Slides ${index + 1}–${index + columns} of ${last() + columns}`
          : `Slide ${index + 1} of ${last() + 1}`
      const announcement = last() ? text : ''

      if (count && count.textContent !== announcement) {
        count.textContent = announcement
      }
    }

    function updateAutoplay(nextPaused: boolean) {
      if (toggle) {
        paused = nextPaused
        toggle.textContent = paused ? 'Play' : 'Pause'
        count?.setAttribute('aria-live', paused || swipeNavigation() ? 'polite' : 'off')
      }
    }

    const refresh = () => {
      let visibleColumns = maxColumns

      if (innerWidth <= 640) {
        visibleColumns = 1
      } else if (innerWidth < 1024) {
        visibleColumns = hasSwipeNavigation ? swipeTabletColumns : 2
      }

      columns = Math.min(maxColumns, visibleColumns, strip.children.length || 1)
      strip.style.setProperty('--slides', String(columns))
      carousel.toggleAttribute('data-single-slide', columns === 1)
      index = Math.max(0, Math.min(last(), Math.round(strip.scrollLeft / stepSize())))

      const size = last() + 1
      const hasNavigation = size > 1

      controls.forEach(({ button, step }) => {
        button.disabled = !hasNavigation || step === undefined
        if (maxColumns > 1 && step !== undefined) {
          const target = index + step
          button.setAttribute('aria-disabled', String(target < 0 || target > last()))
        }
      })
      Array.from(strip.children).forEach((slide, position) => {
        slide.toggleAttribute('inert', position < index || position >= index + columns)
      })

      if (!pages) {
        return
      }
      if (pages.childElementCount !== size) {
        pages.replaceChildren(
          ...Array.from({ length: size }, (_, page) => {
            const button = make('button')
            button.type = 'button'
            button.dataset.carouselPage = String(page)
            button.setAttribute('aria-label', `Go to slide ${page + 1} of ${size}`)

            return button
          }),
        )
      }

      pages.hidden = !hasNavigation
      Array.from(pages.children).forEach((button, page) => {
        if (page === index) {
          button.setAttribute('aria-current', 'true')
        } else {
          button.removeAttribute('aria-current')
        }
      })
    }

    const moveTo = (next: number) => {
      strip.scrollTo({
        left: next * stepSize(),
        behavior: reduceMotion.matches ? 'instant' : 'smooth',
      })
    }

    const move = (delta: number) => {
      const target = index + delta

      if (maxColumns > 1 || swipeNavigation()) {
        if (target >= 0 && target <= last()) {
          moveTo(target)
        }
      } else {
        moveTo((target + last() + 1) % (last() + 1))
      }
    }

    const moveByUser = (delta: number) => {
      updateAutoplay(true)
      move(delta)
    }

    listenForMouseSwipe(
      strip,
      listen,
      () => (innerWidth <= 640 || swipeNavigation()) && last() > 0,
      moveByUser,
    )
    if (hasSwipeNavigation) {
      strip.setAttribute('role', 'group')
      strip.setAttribute('aria-label', carousel.getAttribute('aria-label') || 'Carousel')
      listen(strip, 'keydown', (event) => {
        if (!swipeNavigation() || event.target !== strip || !last()) {
          return
        }

        switch (event.key) {
          case 'ArrowLeft':
          case 'ArrowRight':
            moveByUser(event.key === 'ArrowLeft' ? -1 : 1)
            break
          case 'Home':
          case 'End':
            moveTo(event.key === 'Home' ? 0 : last())
            break
          default:
            return
        }

        event.preventDefault()
      })
    }
    controls.forEach(({ button, step }) => {
      if (step !== undefined) {
        listen(button, 'click', () => moveByUser(step))
      }
    })
    if (pages) {
      listen(pages, 'click', (event) => {
        const button =
          event.target instanceof Element
            ? event.target.closest<HTMLButtonElement>('[data-carousel-page]')
            : null

        if (!button || !pages.contains(button)) {
          return
        }

        const page = inputs.index(button.dataset.carouselPage, last() + 1)

        if (page !== undefined) {
          updateAutoplay(true)
          moveTo(page)
        }
      })
    }

    listen(strip, 'scroll', () => {
      refresh()
      window.clearTimeout(announcementTimer)
      announcementTimer = window.setTimeout(announcePosition, 160)
    })
    listen(window, 'resize', () => {
      refresh()
      updateAutoplay(paused)
      announcePosition()
    })
    signal.addEventListener('abort', () => window.clearTimeout(announcementTimer), { once: true })

    if (toggle) {
      updateAutoplay(paused)
      listen(toggle, 'click', () => updateAutoplay(!paused))
      listen(strip, 'pointerdown', (event) => {
        if (event.pointerType !== 'mouse') {
          updateAutoplay(true)
        }
      })
      listen(strip, 'wheel', () => updateAutoplay(true))
      listen(reduceMotion, 'change', () => {
        if (reduceMotion.matches) {
          updateAutoplay(true)
        }
      })
      repeat(() => {
        if (
          !swipeNavigation() &&
          !paused &&
          !document.hidden &&
          !carousel.matches(':hover, :focus-within') &&
          last()
        ) {
          move(1)
        }
      }, 5000)
    }

    refresh()
    announcePosition()
  }

  list(root, '[data-carousel]').forEach(mountCarouselControls)
}
