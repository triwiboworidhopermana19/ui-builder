import type { CartLine, OrderReceipt, RuntimeContext } from './types.ts'
import { mountDeliveryLocations } from './shopping-bag/delivery-location.ts'

export default function mountShoppingBag(context: RuntimeContext) {
  const { root, signal, onClick, list, listen, make, data, inputs, setSkeletonLoading } = context
  const directory = location.pathname.slice(0, location.pathname.lastIndexOf('/') + 1)
  const format = root.hasAttribute('data-static-export') ? 'html' : 'vue'
  const key = `ui-builder:export-bag:${format}:${directory}:${root.dataset.exportProject}`
  const directKey = key + ':buy-now'
  mountDeliveryLocations(context, key + ':delivery-location')

  const payment = new Map<HTMLElement, string | null>(
    list(root, '[data-cart-status]').map((status) => [status, status.textContent]),
  )

  let memoryOnly = false
  let items = readBag() ?? new Map<string, CartLine>()
  let completedRows: CartLine[] | undefined
  const checkout = mountCheckout()

  function readBag() {
    if (memoryOnly) {
      return
    }

    try {
      const saved = data<unknown[]>(localStorage.getItem(key), [])
      const rows = new Map<string, CartLine>()
      if (Array.isArray(saved)) {
        for (const value of saved) {
          const item = inputs.cartLine(value)

          if (item) {
            rows.set(item.sku, item)
          }
        }
      }

      return rows
    } catch {
      // The mounted storefront can still use an in-memory bag.
      memoryOnly = true
    }
  }

  function saveBag() {
    try {
      localStorage.setItem(key, JSON.stringify([...items.values()]))
    } catch {
      // The mounted storefront can still use an in-memory bag.
      memoryOnly = true
    }
  }

  function directItem() {
    try {
      const saved = data<{ destination: string; item: unknown } | null>(
        sessionStorage.getItem(directKey),
        null,
      )

      if (saved?.destination === location.href) {
        return inputs.cartLine(saved.item)
      }
    } catch {
      // Storage can be unavailable.
    }
  }

  function clearDirectItem() {
    try {
      sessionStorage.removeItem(directKey)
    } catch {
      // Storage can be unavailable.
    }
  }

  function selectedItem(button: HTMLElement) {
    const source = button.closest<HTMLElement>('[data-cart-sku]')

    if (!source) {
      return
    }

    const detail = source.querySelector('.product-stepper output')

    return inputs.cartLine({
      sku: source.dataset.cartSku,
      name: source.dataset.cartName,
      price: inputs.cartNumber(source.dataset.productUnitPrice),
      stock: inputs.cartNumber(source.dataset.productQuantityLimit),
      quantity: inputs.cartNumber(detail?.textContent ?? '1'),
      thumbnail: inputs.imageSource(source.dataset.cartThumbnail),
    })
  }

  function updateBag(item: CartLine, delta: number) {
    items = readBag() ?? items
    const quantity = (items.get(item.sku)?.quantity ?? 0) + delta

    if (quantity > item.stock) {
      return
    }

    if (quantity <= 0) {
      items.delete(item.sku)
    } else {
      items.set(item.sku, { ...item, quantity })
    }

    saveBag()
  }

  function checkoutDestination(button: HTMLElement) {
    const destination = button.dataset.cartDestination

    if (!destination) {
      return
    }

    try {
      const url = new URL(destination, location.href)

      if (url.protocol === location.protocol && url.origin === location.origin) {
        return url.href
      }
    } catch {
      // An invalid checkout URL cannot be used.
    }
  }

  function quantityControl(item: CartLine, step: number) {
    const label = step < 0 ? 'Remove one ' : 'Add one '
    const button = make('button', step < 0 ? '−' : '+')
    button.type = 'button'
    button.dataset.cartStep = String(step)
    button.dataset.sku = item.sku
    button.setAttribute('aria-label', label + item.name)
    button.disabled = step > 0 && item.quantity >= item.stock

    return button
  }

  function renderCartRow(item: CartLine) {
    const row = make('li')
    row.className = 'cart-row'
    const source = inputs.imageSource(item.thumbnail)
    if (source) {
      const thumbnail = make('img')
      thumbnail.className = 'shopping-bag-thumbnail'
      thumbnail.src = source
      thumbnail.alt = ''
      thumbnail.width = 64
      thumbnail.height = 64
      thumbnail.loading = 'lazy'
      thumbnail.referrerPolicy = 'no-referrer'
      row.append(thumbnail)
    }

    const meta = make('div')
    const summary = make('div')
    summary.className = 'cart-line-summary'
    summary.append(
      make('strong', item.name),
      make('span', inputs.money(item.price * item.quantity)),
    )
    const controls = make('div')
    controls.className = 'cart-controls'
    controls.append(
      quantityControl(item, -1),
      make('span', String(item.quantity)),
      quantityControl(item, 1),
    )
    meta.append(summary, controls)
    row.append(meta)

    return row
  }

  function renderList(bag: HTMLElement, rows: CartLine[]) {
    const lines = bag.querySelector<HTMLElement>('[data-cart-lines]')
    const empty = bag.querySelector<HTMLElement>('[data-cart-empty]')

    if (!lines || !empty) {
      return
    }

    lines.replaceChildren(...rows.map(renderCartRow))
    lines.hidden = !rows.length
    empty.hidden = rows.length > 0
  }

  function renderTotals(totals: HTMLElement, rows: CartLine[]) {
    const subtotal = rows.reduce((sum, item) => sum + item.price * item.quantity, 0)
    const shipping = inputs.cartShipping(subtotal, rows.length > 0)
    const lineSubtotal = totals.querySelector('[data-cart-subtotal]')
    const lineShipping = totals.querySelector('[data-cart-shipping]')
    const grandTotal = totals.querySelector('[data-cart-grand-total]')

    if (lineSubtotal) {
      lineSubtotal.textContent = inputs.money(subtotal)
    }
    if (lineShipping) {
      lineShipping.textContent = rows.length && !shipping ? 'Free' : inputs.money(shipping)
    }
    if (grandTotal) {
      grandTotal.textContent = inputs.money(subtotal + shipping)
    }

    const summary = totals.querySelector<HTMLElement>('[data-cart-summary-lines]')
    if (summary) {
      summary.replaceChildren(
        ...rows.map(({ name, quantity }) => make('li', `${name} × ${quantity}`)),
      )
      summary.hidden = !rows.length
    }
  }

  function checkoutRows() {
    if (completedRows) {
      return completedRows
    }

    const direct = directItem()

    return direct ? [direct] : [...items.values()]
  }

  function showReceipt(form: HTMLFormElement, receipt: OrderReceipt, activeForm: HTMLFormElement) {
    const detail = form
      .closest('[data-demo-checkout]')
      ?.querySelector<HTMLElement>('[data-order-receipt]')

    if (!detail) {
      return
    }

    const id = detail.querySelector('[data-checkout-receipt-id]')
    const total = detail.querySelector('[data-checkout-receipt-total]')

    if (id) {
      id.textContent = receipt.id
    }
    if (total) {
      total.textContent = inputs.money(receipt.total)
    }

    form.hidden = true
    detail.hidden = false

    if (form === activeForm) {
      detail.querySelector<HTMLElement>('[data-checkout-confirmation]')?.focus()
    }
  }

  function mountCheckout() {
    const forms = list<HTMLFormElement>(root, 'form[data-checkout-form]')

    if (!forms.length) {
      return
    }

    const skeletons = list(root, '[data-checkout-loading]')
    let loading = true

    for (const section of skeletons) {
      setSkeletonLoading(section, true)
    }

    const timer = setTimeout(() => {
      stopLoading()
      refresh()
    }, 1500)
    signal.addEventListener(
      'abort',
      () => {
        clearTimeout(timer)
        stopLoading()
      },
      { once: true },
    )

    function stopLoading() {
      for (const section of skeletons) {
        setSkeletonLoading(section, false)
      }

      loading = false
    }

    function sync(rows: CartLine[]) {
      for (const form of forms) {
        const fields = form.querySelector<HTMLFieldSetElement>('[data-checkout-fields]')
        const submitButton = form.querySelector<HTMLButtonElement>('[data-checkout-submit]')
        const empty = form.querySelector<HTMLElement>('[data-checkout-empty]')

        if (fields) {
          fields.disabled = loading || Boolean(completedRows)
        }
        if (submitButton) {
          submitButton.disabled = loading || Boolean(completedRows) || !rows.length
        }
        if (empty) {
          empty.hidden = loading || Boolean(rows.length)
        }
      }
    }

    function submit(form: HTMLFormElement) {
      const error = form.querySelector('[data-checkout-error]')

      if (!error) {
        return
      }

      error.textContent = ''

      if (loading || completedRows) {
        return
      }

      items = readBag() ?? items
      const direct = directItem()
      const rows = direct ? [direct] : [...items.values()]
      if (!rows.length) {
        refresh()

        return
      }

      const delivery = inputs.validateDelivery(Object.fromEntries(new FormData(form)))
      if (!delivery.success) {
        error.textContent = delivery.message
        const field = form.elements.namedItem(delivery.field)
        if (field instanceof HTMLElement) {
          field.setAttribute('aria-invalid', 'true')
          field.focus()
        }

        return
      }

      try {
        const receipt = inputs.placeDemoOrder(rows, key + ':receipt')
        completedRows = rows

        if (direct) {
          clearDirectItem()
        } else {
          items.clear()
          saveBag()
        }

        refresh()

        for (const formToUpdate of forms) {
          showReceipt(formToUpdate, receipt, form)
        }
      } catch (failure) {
        error.textContent =
          failure instanceof Error ? failure.message : 'The demo order could not be placed.'
      }
    }

    for (const form of forms) {
      listen(form, 'submit', (event) => {
        event.preventDefault()

        for (const field of list(form, '[aria-invalid="true"]')) {
          field.removeAttribute('aria-invalid')
        }

        submit(form)
      })
    }

    return { sync }
  }

  function syncPurchaseButtons() {
    for (const button of list<HTMLButtonElement>(root, '[data-cart-add]')) {
      const item = selectedItem(button)
      button.disabled = !item || item.quantity + (items.get(item.sku)?.quantity ?? 0) > item.stock
    }

    for (const button of list<HTMLButtonElement>(root, '[data-cart-buy]')) {
      button.disabled = !selectedItem(button) || !checkoutDestination(button)
    }
  }

  function refresh() {
    const rows = [...items.values()]
    const orderRows = checkoutRows()
    const count = rows.reduce((sum, item) => sum + item.quantity, 0)

    for (const badge of list(root, '[data-bag-count]')) {
      badge.textContent = String(count)
    }
    for (const button of list(root, '[data-bag-label]')) {
      const itemLabel = count === 1 ? 'item' : 'items'
      button.setAttribute('aria-label', `${button.dataset.bagLabel}, ${count} ${itemLabel}`)
    }

    for (const bag of list(root, '[data-cart-items]')) {
      renderList(bag, rows)
    }

    for (const totals of list(root, '[data-cart-total]')) {
      renderTotals(totals, totals.hasAttribute('data-cart-checkout-totals') ? orderRows : rows)
    }

    for (const [status, note] of payment) {
      const sku = status.closest<HTMLElement>('[data-cart-sku]')?.dataset.cartSku
      const quantity = sku ? items.get(sku)?.quantity : undefined
      status.textContent = quantity ? `${quantity} in your bag · ${note}` : note
    }

    syncPurchaseButtons()
    checkout?.sync(orderRows)
  }

  onClick('[data-cart-add]', (button) => {
    const item = selectedItem(button)

    if (item) {
      updateBag(item, item.quantity)
    }

    refresh()
  })
  onClick('[data-product-increase], [data-product-decrease]', syncPurchaseButtons)
  onClick('[data-cart-step]', (button) => {
    const { sku, cartStep } = button.dataset
    const item = sku ? items.get(sku) : undefined
    const step = inputs.step(cartStep)

    if (step === undefined || !item) {
      return
    }

    const bag = button.closest<HTMLElement>('[data-cart-items]')

    if (!bag) {
      return
    }

    updateBag(item, step)
    refresh()
    const replacement = list<HTMLButtonElement>(bag, '[data-cart-step]').find(
      (control) => control.dataset.sku === sku && control.dataset.cartStep === cartStep,
    )

    const focusTarget = replacement && !replacement.disabled ? replacement : bag
    focusTarget.focus({ preventScroll: true })
  })
  onClick('[data-cart-checkout]', clearDirectItem)
  onClick('[data-cart-buy]', (button) => {
    const destination = checkoutDestination(button)
    const item = selectedItem(button)

    if (!destination || !item) {
      return
    }

    try {
      sessionStorage.setItem(directKey, JSON.stringify({ destination, item }))
    } catch {
      // Keep the selection in the bag if session storage is unavailable.
      updateBag(item, item.quantity)
    }

    location.assign(destination)
  })

  function restoreBag() {
    items = readBag() ?? items
    refresh()
  }

  listen(window, 'pageshow', restoreBag)
  listen(window, 'storage', (event) => {
    if (event.key === key || event.key === null) {
      restoreBag()
    }
  })
  refresh()
}
