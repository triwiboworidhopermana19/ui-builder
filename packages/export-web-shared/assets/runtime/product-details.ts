import type { RuntimeContext } from './types.ts'

/* Product thumbnails, quantity estimates, review links, and sharing. */
export default function mountProductDetails({
  root,
  onClick,
  list,
  listen,
  reduceMotion,
  inputs,
}: RuntimeContext) {
  for (const panel of list(root, '[data-product-unit-price][data-product-quantity-limit]')) {
    mountQuantityEstimate(panel)
  }

  onClick('[data-gallery-source]', (node) => {
    const page = node.closest('[data-product-page]')
    const photo = page?.querySelector<HTMLImageElement>('[data-product-photo]')
    const source = inputs.imageSource(node.dataset.gallerySource)

    if (!page || !photo || !source) {
      return
    }

    photo.src = source
    photo.alt = node.dataset.galleryAlt ?? ''

    for (const button of list(page, '[data-gallery-source]')) {
      button.setAttribute('aria-pressed', String(button === node))
    }
  })

  onClick('[data-review-jump]', (node, event) => {
    const heading = node
      .closest('[data-product-page]')
      ?.querySelector<HTMLElement>('#product-reviews-heading')

    if (!heading) {
      return
    }

    event.preventDefault()
    heading.focus({ preventScroll: true })
    heading.scrollIntoView({ behavior: reduceMotion.matches ? 'instant' : 'smooth' })
  })

  onClick('[data-share-product]', (node) => {
    const dialog = node
      .closest('[data-product-page]')
      ?.querySelector<HTMLDialogElement>('.product-share-dialog')

    const field = dialog?.querySelector('input')
    const status = dialog?.querySelector<HTMLElement>('[data-share-status]')

    if (!field || !status || typeof dialog?.showModal !== 'function') {
      return
    }

    field.value = location.href
    status.hidden = true

    if (!dialog.open) {
      dialog.showModal()
    }
  })

  onClick('[data-copy-product]', (node) => {
    void copyProductLink(node)
  })

  function mountQuantityEstimate(panel: HTMLElement) {
    const price = Number(panel.dataset.productUnitPrice)
    const limit = Number(panel.dataset.productQuantityLimit)
    const quantityDisplay = panel.querySelector('.product-stepper output')
    const subtotal = panel.querySelector('.product-purchase-subtotal strong')
    const decrease = panel.querySelector<HTMLButtonElement>('[data-product-decrease]')
    const increase = panel.querySelector<HTMLButtonElement>('[data-product-increase]')

    if (!quantityDisplay || !subtotal || !decrease || !increase) {
      return
    }
    if (!Number.isSafeInteger(price) || price < 0 || !Number.isSafeInteger(limit) || limit < 1) {
      return
    }
    if (!Number.isSafeInteger(price * limit)) {
      return
    }

    let quantity = 1

    const change = (step: number) => {
      quantity = Math.max(1, Math.min(limit, quantity + step))
      quantityDisplay.textContent = String(quantity)
      subtotal.textContent = inputs.money(price * quantity)
      decrease.disabled = quantity <= 1
      increase.disabled = quantity >= limit
    }

    listen(decrease, 'click', () => change(-1))
    listen(increase, 'click', () => change(1))
    change(0)
  }
}

async function copyProductLink(node: HTMLElement) {
  const dialog = node.closest('dialog')
  const field = dialog?.querySelector('input')
  const status = dialog?.querySelector<HTMLElement>('[data-share-status]')

  if (!field || !status) {
    return
  }

  try {
    await navigator.clipboard.writeText(field.value)
    status.textContent = 'Link copied.'
  } catch {
    field.focus()
    field.select()
    status.textContent = 'Link selected. Copy it with your browser or keyboard.'
  }

  status.hidden = false
}
