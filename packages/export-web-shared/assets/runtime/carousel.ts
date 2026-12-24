import type { RuntimeContext } from './types.ts'

/* Responsive carousel controls and autoplay. */
export default function mountCarousel({
  root,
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

    const refresh = () => {
      let visibleColumns = maxColumns

      if (innerWidth <= 640) {
        visibleColumns = 1
      } else if (innerWidth < 1024) {
        visibleColumns = 2
      }

      columns = Math.min(maxColumns, visibleColumns, strip.children.length || 1)
      strip.style.setProperty('--slides', String(columns))
      carousel.toggleAttribute('data-single-slide', columns === 1)
      index = Math.max(0, Math.min(last(), Math.round(strip.scrollLeft / stepSize())))

      const size = last() + 1
      const hasNavigation = size > 1

      if (count) {
        count.textContent = hasNavigation ? `Slide ${index + 1} of ${size}` : ''
      }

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

      if (maxColumns > 1) {
        if (target >= 0 && target <= last()) {
          moveTo(target)
        }
      } else {
        moveTo((target + last() + 1) % (last() + 1))
      }
    }
    controls.forEach(({ button, step }) => {
      if (step !== undefined) {
        listen(button, 'click', () => move(step))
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
          moveTo(page)
        }
      })
    }

    listen(strip, 'scroll', refresh)
    listen(window, 'resize', refresh)
    if (toggle) {
      toggle.textContent = paused ? 'Play' : 'Pause'
      listen(toggle, 'click', () => {
        paused = !paused
        toggle.textContent = paused ? 'Play' : 'Pause'
      })
      listen(reduceMotion, 'change', () => {
        if (reduceMotion.matches) {
          paused = true
          toggle.textContent = 'Play'
        }
      })
      repeat(() => {
        if (!paused && !document.hidden && !carousel.matches(':hover, :focus-within') && last()) {
          move(1)
        }
      }, 5000)
    }

    refresh()
  }

  list(root, '[data-carousel]').forEach(mountCarouselControls)
}
