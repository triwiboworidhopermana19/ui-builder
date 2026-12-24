import type { RuntimeContext } from './types.ts'

/* Section links, sidebar controls, and dialog dismissal. */
export default function mountNavigation({
  root,
  signal,
  listen,
  onClick,
  list,
  feature,
  reduceMotion,
  closeSidebar,
}: RuntimeContext) {
  function mountMobileNavigation() {
    for (const navigation of list(root, '[data-mobile-navigation]')) {
      const toggle = navigation.querySelector('.mobile-navigation-toggle')
      const drawer = navigation.querySelector<HTMLDialogElement>('[data-mobile-navigation-drawer]')
      const sheet = drawer?.querySelector('.mobile-navigation-sheet')
      const links = navigation.querySelector('[data-mobile-navigation-links]')

      if (!toggle || !drawer || !sheet || !links) {
        continue
      }

      const restoreLinks = () => {
        navigation.append(links)
        toggle.setAttribute('aria-expanded', 'false')
      }

      listen(toggle, 'click', () => {
        if (drawer.open) {
          return
        }

        sheet.append(links)
        drawer.showModal()
        toggle.setAttribute('aria-expanded', 'true')
      })
      listen(drawer, 'close', () => {
        if (!drawer.open) {
          restoreLinks()
        }
      })
      listen(drawer, 'click', (event) => {
        if (
          event.target === drawer ||
          (event.target instanceof Element &&
            event.target.closest('.mobile-navigation-close, a[href]'))
        ) {
          drawer.close()
        }
      })
      listen(window, 'resize', () => {
        if (drawer.open && !toggle.getClientRects().length) {
          drawer.close()
        }
      })
      signal.addEventListener(
        'abort',
        () => {
          if (drawer.open) {
            drawer.close()
          }

          restoreLinks()
        },
        { once: true },
      )
    }
  }

  mountMobileNavigation()

  for (const sidebar of list(root, '[data-admin-sidebar]')) {
    const dashboard = sidebar.closest('[data-dashboard]')
    const drawer = sidebar.querySelector<HTMLDialogElement>('dialog[data-drawer-panel]')

    if (!dashboard || !drawer) {
      continue
    }

    let compact: boolean | undefined

    const measure = () => {
      const narrow = dashboard.clientWidth < 896

      if (compact === narrow) {
        return
      }

      compact = narrow
      dashboard.toggleAttribute('data-admin-compact', narrow)
      closeSidebar(sidebar)

      if (narrow) {
        drawer.close()
      } else if (!drawer.open) {
        drawer.show()
      }
    }

    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(dashboard)
    signal.addEventListener('abort', () => observer.disconnect(), { once: true })
    listen(drawer, 'cancel', (event) => {
      event.preventDefault()
      closeSidebar(sidebar)
    })
    listen(drawer, 'click', (event) => {
      if (event.target === drawer && drawer.matches(':modal')) {
        closeSidebar(sidebar)
      }
    })
  }

  onClick('[data-drawer-toggle]', (node) => {
    const sidebar = node.closest('[data-sidebar]')

    if (!sidebar) {
      return
    }
    if (sidebar.hasAttribute('data-open')) {
      return closeSidebar(sidebar)
    }

    sidebar.querySelector<HTMLDialogElement>('dialog[data-drawer-panel]')?.showModal()
    sidebar.setAttribute('data-open', '')
    node.setAttribute('aria-expanded', 'true')
  })

  onClick('[data-admin-sidebar-toggle]', (node) => {
    const sidebar = node.closest('[data-admin-sidebar]')

    if (!sidebar) {
      return
    }

    const collapsed = sidebar.toggleAttribute('data-collapsed')
    node.setAttribute('aria-expanded', String(!collapsed))
    node.setAttribute('aria-label', collapsed ? 'Expand sidebar' : 'Collapse sidebar')
  })

  onClick('[data-close-admin-drawer]', (node) => closeSidebar(node.closest('[data-sidebar]')))

  onClick('[data-section-link]', (node, event) => {
    const { sectionLink, collectionLink } = node.dataset

    if (!sectionLink) {
      return
    }

    const instance = node.closest('[data-instance]')

    const findAnchor = (container: Element) =>
      list(container, '[data-anchor]').find((anchor) => anchor.dataset.anchor === sectionLink)

    const target = (instance && findAnchor(instance)) ?? findAnchor(root)
    const behavior = reduceMotion.matches ? 'instant' : 'smooth'
    if (!target) {
      if (sectionLink === 'top') {
        event.preventDefault()
        window.scrollTo({ top: 0, behavior })
      }

      return
    }

    event.preventDefault()

    if (collectionLink) {
      feature('catalog')?.selectCategory(target, collectionLink)
    }

    target.focus({ preventScroll: true })
    target.scrollIntoView({ behavior })
  })

  for (const disclosure of list<HTMLDetailsElement>(root, '[data-navigation-disclosure]')) {
    listen(disclosure, 'click', (event) => {
      if (event.target instanceof Element && event.target.closest('a[href]')) {
        disclosure.open = false
      }
    })
    listen(disclosure, 'keydown', (event) => {
      if (!(event instanceof KeyboardEvent) || event.key !== 'Escape' || !disclosure.open) {
        return
      }

      event.preventDefault()
      event.stopPropagation()
      disclosure.open = false
      disclosure.querySelector('summary')?.focus()
    })
  }

  onClick('[data-back]', () => history.back())
  onClick('[data-close-dialog]', (node) => node.closest('dialog')?.close?.())

  listen(document, 'keydown', (event) => {
    if (!(event instanceof KeyboardEvent) || event.key !== 'Escape') {
      return
    }

    list(root, '[data-sidebar][data-open]').forEach(closeSidebar)
  })
}
