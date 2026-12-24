// The documentation shell follows the upstream UI Builder docs (MIT).
export function mountDocumentation(scope, signal) {
  const { document } = globalThis
  const layout = scope.querySelector('[data-anchor="docs-layout"]')
  const navigation = layout?.querySelector('[data-anchor="docs-nav"]')
  const links = navigation?.querySelector('[data-mobile-navigation-links]')
  const mobileToggle = navigation?.querySelector('.mobile-navigation-toggle')
  const brand = links?.querySelector(':scope > a')

  if (!layout || !navigation || !links || !mobileToggle || !brand) {
    return
  }

  const systemTheme = globalThis.matchMedia('(prefers-color-scheme: dark)')
  const themeKey = 'ui-builder-docs-theme'
  const sidebarKey = 'ui-builder-docs-sidebar'
  const themeOptions = ['light', 'dark', 'system']
  const sidebarIcon =
    '<svg aria-hidden="true" viewBox="0 0 24 24"><rect x="3" y="3" width="18" height="18" rx="2"/><path d="M9 3v18"/></svg>'
  const themeIcons = `
    <svg class="docs-sun" aria-hidden="true" viewBox="0 0 24 24">
      <circle cx="12" cy="12" r="4"/>
      <path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5"/>
    </svg>
    <svg class="docs-moon" aria-hidden="true" viewBox="0 0 24 24">
      <path d="M20.9 13A9 9 0 0 1 11 3.1 9 9 0 1 0 20.9 13Z"/>
    </svg>`

  const root = document.documentElement
  const storedTheme = readSetting(themeKey)
  let theme = themeOptions.includes(storedTheme) ? storedTheme : 'system'

  function readSetting(key) {
    try {
      return globalThis.localStorage.getItem(key)
    } catch {
      return null
    }
  }

  function writeSetting(key, value) {
    try {
      globalThis.localStorage.setItem(key, value)
    } catch {
      // The controls also work when storage is unavailable.
    }
  }

  function applyTheme() {
    if (theme === 'system') {
      root.dataset.docsTheme = systemTheme.matches ? 'dark' : 'light'
      return
    }

    root.dataset.docsTheme = theme
  }

  applyTheme()

  if (readSetting(sidebarKey) === 'collapsed') {
    root.dataset.docsSidebar = 'collapsed'
  }

  systemTheme.addEventListener('change', applyTheme, { signal })

  signal?.addEventListener(
    'abort',
    () => {
      delete root.dataset.docsTheme
      delete root.dataset.docsSidebar
    },
    { once: true },
  )

  function createThemeMenu() {
    const menu = document.createElement('details')
    menu.className = 'docs-theme'
    menu.innerHTML = `
      <summary class="docs-icon-button" aria-label="Toggle theme" title="Toggle theme">${themeIcons}</summary>
      <div class="docs-theme-options" role="group" aria-label="Color theme">
        <button type="button" data-theme="light">Light</button>
        <button type="button" data-theme="dark">Dark</button>
        <button type="button" data-theme="system">System</button>
      </div>`

    const summary = menu.querySelector('summary')
    const buttons = menu.querySelectorAll('button')

    function updateSelection() {
      for (const button of buttons) {
        button.setAttribute('aria-pressed', String(button.dataset.theme === theme))
      }
    }

    for (const button of buttons) {
      button.addEventListener('click', () => {
        theme = button.dataset.theme
        writeSetting(themeKey, theme)
        applyTheme()
        updateSelection()
        menu.open = false
        summary.focus()
      })
    }

    menu.addEventListener('keydown', (event) => {
      if (event.key === 'Escape' && menu.open) {
        event.preventDefault()
        event.stopPropagation()
        menu.open = false
        summary.focus()
      }
    })

    document.addEventListener(
      'click',
      (event) => {
        if (!menu.contains(event.target)) {
          menu.open = false
        }
      },
      { signal },
    )

    updateSelection()
    return menu
  }

  function createHeader(layout, navigation, links, mobileToggle) {
    const home = layout.closest('[data-export-page]').dataset.exportPage === 'home'
    const current = links.querySelector(':scope > .container a[aria-current="page"]')
    const group = current?.closest('.container')?.querySelector('h2')
    const header = document.createElement('header')
    header.className = 'docs-header'
    header.innerHTML = `
      <button type="button" class="docs-desktop-toggle docs-icon-button"
        aria-label="Toggle sidebar" title="Toggle sidebar">${sidebarIcon}</button>
      <nav class="docs-breadcrumb" aria-label="Breadcrumb">
        <span class="docs-breadcrumb-group"></span>
        <span class="docs-breadcrumb-group" aria-hidden="true">›</span>
        <span aria-current="page"></span>
      </nav>`

    const breadcrumb = header.querySelectorAll('span')
    breadcrumb[0].textContent = group?.textContent ?? 'Documentation'
    breadcrumb[2].textContent = home ? 'Home' : (current?.textContent ?? document.title)

    const desktopToggle = header.querySelector('button')

    function setSidebarExpanded(expanded) {
      root.dataset.docsSidebar = expanded ? 'expanded' : 'collapsed'
      desktopToggle.setAttribute('aria-expanded', String(expanded))
    }

    desktopToggle.setAttribute('aria-controls', navigation.id)
    setSidebarExpanded(root.dataset.docsSidebar !== 'collapsed')

    desktopToggle.addEventListener('click', () => {
      setSidebarExpanded(root.dataset.docsSidebar === 'collapsed')
      writeSetting(sidebarKey, root.dataset.docsSidebar)
    })

    mobileToggle.innerHTML = sidebarIcon
    mobileToggle.classList.add('docs-icon-button')
    header.prepend(mobileToggle)

    layout.prepend(header)
  }

  function filterChapters(groups, terms) {
    const matches = []

    for (const { section, chapters } of groups) {
      let hasMatch = false

      for (const { link, text } of chapters) {
        link.hidden = !terms.every((term) => text.includes(term))

        if (!link.hidden) {
          matches.push(link)
          hasMatch = true
        }
      }

      section.hidden = !hasMatch
    }

    return matches
  }

  function enableSearchShortcut(input) {
    function focusSearch(event) {
      if (
        event.defaultPrevented ||
        event.isComposing ||
        event.key !== '/' ||
        event.altKey ||
        event.ctrlKey ||
        event.metaKey ||
        event.target?.closest?.('input, textarea, select, [contenteditable]') ||
        !input.getClientRects().length
      ) {
        return
      }

      const dialog = document.querySelector('dialog[open]')
      if (dialog && !dialog.contains(input)) {
        return
      }

      event.preventDefault()
      input.focus()
    }

    document.addEventListener('keydown', focusSearch, { signal })
  }

  function createChapterSearch(links) {
    const groups = [...links.querySelectorAll(':scope > .container')].map((section) => {
      const heading = section.querySelector('h2')?.textContent ?? ''
      const chapters = [...section.querySelectorAll('a[href]')].map((link) => ({
        link,
        text: `${heading} ${link.textContent}`.toLowerCase(),
      }))

      return { section, chapters }
    })

    const search = document.createElement('div')
    search.className = 'docs-chapter-search'
    search.setAttribute('role', 'search')
    search.setAttribute('aria-label', 'Documentation')
    search.innerHTML = `
      <svg aria-hidden="true" viewBox="0 0 24 24">
        <circle cx="10.5" cy="10.5" r="5.5"/><path d="m15 15 4 4"/>
      </svg>
      <input type="search" aria-label="Find a chapter" placeholder="Find a chapter…"
        autocomplete="off" enterkeyhint="search">
      <kbd aria-hidden="true">/</kbd>
      <button type="button" class="docs-icon-button" aria-label="Clear chapter search" hidden>×</button>`

    const status = document.createElement('p')
    status.className = 'docs-search-status'
    status.setAttribute('role', 'status')

    const input = search.querySelector('input')
    const shortcut = search.querySelector('kbd')
    const clear = search.querySelector('button')
    let firstMatch

    function update() {
      const terms = input.value.trim().toLowerCase().split(/\s+/).filter(Boolean)
      const matches = filterChapters(groups, terms)

      firstMatch = terms.length ? matches[0] : undefined
      clear.hidden = input.value === ''
      shortcut.hidden = !clear.hidden
      status.toggleAttribute('data-empty', terms.length > 0 && !matches.length)
      links.scrollTop = 0

      if (!terms.length) {
        status.textContent = ''
      } else if (!matches.length) {
        status.textContent = 'No chapters found.'
      } else {
        status.textContent =
          matches.length === 1 ? '1 chapter found.' : `${matches.length} chapters found.`
      }
    }

    function clearSearch() {
      input.value = ''
      update()
      input.focus()
    }

    clear.addEventListener('click', clearSearch)
    input.addEventListener('input', update)
    input.addEventListener('keydown', (event) => {
      if (event.isComposing) {
        return
      }

      if (event.key === 'Escape' && input.value) {
        event.preventDefault()
        clearSearch()
      } else if (event.key === 'Enter' && firstMatch) {
        event.preventDefault()
        firstMatch.click()
      }
    })
    enableSearchShortcut(input)

    return { search, status }
  }

  function addSidebarHeader(navigation, links, brand) {
    const header = document.createElement('div')
    header.className = 'docs-sidebar-header'
    const row = document.createElement('div')
    row.className = 'docs-sidebar-brand-row'
    const actions = document.createElement('div')
    actions.className = 'docs-sidebar-actions'

    brand.classList.add('docs-brand')
    brand.setAttribute('aria-label', 'UI Builder documentation')
    brand.innerHTML = '<span class="docs-brand-mark" aria-hidden="true">UI</span> UI Builder'
    actions.append(createThemeMenu())

    const drawer = navigation.querySelector('dialog[data-mobile-navigation-drawer]')
    const close = drawer?.querySelector('.mobile-navigation-close')
    if (close) {
      const heading = close.parentElement
      close.removeAttribute('autofocus')
      close.classList.add('docs-icon-button')
      close.setAttribute('aria-label', 'Close sidebar')
      actions.append(close)
      heading.remove()
    }
    drawer?.setAttribute('aria-label', 'Sidebar')
    drawer?.addEventListener('toggle', () => {
      if (drawer.open) {
        close?.focus({ preventScroll: true })
      }
    })

    const { search, status } = createChapterSearch(links)
    row.append(brand, actions)
    header.append(row, search)
    links.prepend(header, status)
  }

  function addCodeControls(layout) {
    for (const snippet of layout.querySelectorAll('.ui-code-panel')) {
      const code = snippet.querySelector('pre > code')

      if (!code || snippet.querySelector('[data-workspace-copy]')) {
        continue
      }

      let caption = snippet.querySelector('figcaption')
      if (!caption) {
        caption = document.createElement('figcaption')
        caption.textContent = 'Example'
        snippet.prepend(caption)
      }
      caption.classList.add('docs-code-toolbar')

      const copy = document.createElement('button')
      copy.type = 'button'
      copy.textContent = 'Copy code'
      copy.addEventListener('click', async () => {
        try {
          await globalThis.navigator.clipboard.writeText(code.textContent)
          copy.textContent = 'Copied'
        } catch {
          const range = document.createRange()
          range.selectNodeContents(code)
          globalThis.getSelection()?.removeAllRanges()
          globalThis.getSelection()?.addRange(range)
          copy.textContent = 'Code selected'
        }
      })

      caption.append(copy)
    }
  }

  function addChapterOutline(layout) {
    if (layout.closest('[data-export-page]').dataset.exportPage === 'home') {
      return
    }

    const article = layout.querySelector('[data-anchor="docs-article"]')
    const headings = article?.querySelectorAll(':scope > h2, :scope > .container > h2')

    if (!headings || headings.length < 2) {
      return
    }

    const outline = document.createElement('nav')
    outline.className = 'docs-chapter-outline'
    outline.setAttribute('aria-label', 'On this page')
    outline.innerHTML = '<p>On this page</p><ul></ul>'
    const list = outline.querySelector('ul')

    for (const heading of headings) {
      const name = heading.textContent.trim()
      const slug = name
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-+|-+$/g, '')
      const id = 'docs-section-' + slug
      heading.id ||= document.getElementById(id) ? id + '-' + list.childElementCount : id

      const item = document.createElement('li')
      const link = document.createElement('a')
      link.href = '#' + heading.id
      link.textContent = name
      item.append(link)
      list.append(item)
    }

    function updateCurrentSection() {
      for (const link of outline.querySelectorAll('a')) {
        if (link.hash === globalThis.location.hash) {
          link.setAttribute('aria-current', 'location')
        } else {
          link.removeAttribute('aria-current')
        }
      }
    }

    const readingLayout = document.createElement('div')
    readingLayout.className = 'docs-reading-layout'
    article.before(readingLayout)
    readingLayout.append(article, outline)

    updateCurrentSection()
    globalThis.addEventListener('hashchange', updateCurrentSection, { signal })
  }

  function styleNextChapterLinks(layout) {
    for (const link of layout.querySelectorAll('[data-anchor="docs-next"] > a')) {
      const title = link.textContent.trim().replace(/^Next\s*→\s*/, '')
      const copy = document.createElement('span')
      copy.className = 'docs-next-copy'
      const label = document.createElement('span')
      label.className = 'docs-next-label'
      label.textContent = 'Next chapter'
      const destination = document.createElement('span')
      destination.textContent = title

      const arrow = document.createElement('span')
      arrow.className = 'docs-next-arrow'
      arrow.setAttribute('aria-hidden', 'true')
      arrow.textContent = '→'

      copy.append(label, destination)
      link.replaceChildren(copy, arrow)
    }
  }

  navigation.id = 'docs-sidebar'
  createHeader(layout, navigation, links, mobileToggle)

  const footer = layout.parentElement.querySelector(':scope > footer')

  if (footer) {
    layout.append(footer)
  }

  addSidebarHeader(navigation, links, brand)
  addCodeControls(layout)
  addChapterOutline(layout)
  styleNextChapterLinks(layout)
}
