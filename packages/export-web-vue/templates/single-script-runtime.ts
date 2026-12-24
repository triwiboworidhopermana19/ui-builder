import '../vendor/interactions.js'

const browser = globalThis as typeof globalThis & {
  UIBuilderExport?: (root: HTMLElement) => () => void
}

export function mountInteractions(root: HTMLElement) {
  return browser.UIBuilderExport?.(root)
}
