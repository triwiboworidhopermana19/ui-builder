// Keep this function self-contained so the web exporters can emit it as a module or classic script.
export function mountCodeWorkspace({ root, signal }) {
  const files = root.querySelectorAll('[data-workspace-file]')
  const panels = root.querySelectorAll('[data-workspace-panel]')
  const document = root.ownerDocument
  const treeToggle = root.querySelector('[data-workspace-tree-toggle]')

  if (treeToggle) {
    treeToggle.setAttribute('aria-expanded', 'false')
    treeToggle.removeAttribute('hidden')
    treeToggle.addEventListener(
      'click',
      () => {
        const expanded = treeToggle.getAttribute('aria-expanded') === 'true'
        treeToggle.setAttribute('aria-expanded', String(!expanded))
      },
      { signal },
    )
  }

  for (const file of files) {
    file.addEventListener(
      'click',
      () => {
        const path = file.getAttribute('data-workspace-file')

        for (const option of files) {
          if (option === file) {
            option.setAttribute('aria-current', 'true')
          } else {
            option.removeAttribute('aria-current')
          }
        }

        for (const panel of panels) {
          panel.toggleAttribute('hidden', panel.getAttribute('data-workspace-panel') !== path)
        }

        if (treeToggle?.getClientRects().length) {
          treeToggle.setAttribute('aria-expanded', 'false')
          treeToggle.focus()
        }
      },
      { signal },
    )
  }

  for (const copy of root.querySelectorAll('[data-workspace-copy]')) {
    copy.addEventListener(
      'click',
      async () => {
        const code = copy.closest('[data-workspace-panel]')?.querySelector('pre > code')
        if (!code) {
          return
        }

        const clipboard = document.defaultView?.navigator.clipboard
        if (clipboard) {
          try {
            await clipboard.writeText(code.textContent ?? '')
            copy.textContent = 'Copied'
            return
          } catch {
            // Select the original code when browser clipboard access is unavailable.
          }
        }

        const selection = document.getSelection()
        if (selection) {
          const range = document.createRange()
          range.selectNodeContents(code)
          selection.removeAllRanges()
          selection.addRange(range)
          copy.textContent = 'Code selected'
        }
      },
      { signal },
    )
  }
}
