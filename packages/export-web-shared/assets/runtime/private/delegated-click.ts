import type { ClickHandler, Listen } from '../types.ts'

export function createDelegatedClick(root: HTMLElement, listen: Listen) {
  const handlers: { selector: string; handler: ClickHandler }[] = []

  function onClick(selector: string, handler: ClickHandler) {
    handlers.push({ selector, handler })
  }

  function attach() {
    if (!handlers.length) {
      return
    }

    listen(root, 'click', (event) => {
      const target = event.target as Element | null
      const control = target?.closest?.<HTMLElement>('a, button')

      if (!control) {
        return
      }

      const action = handlers.find(({ selector }) => control.matches(selector))
      action?.handler(control, event)
    })
  }

  return { onClick, attach }
}
