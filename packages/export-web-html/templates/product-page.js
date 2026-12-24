/* Mount the matching catalog record before shared components and interactions start. */
{
  const catalog = globalThis.UIBuilderProducts
  const slug = new URLSearchParams(location.search).get('slug')

  const product =
    slug && catalog && Object.hasOwn(catalog.products, slug) ? catalog.products[slug] : null
  const fallback = document.querySelector('#product-unavailable')

  if (product) {
    const template = document.querySelector('#product-page-template')
    const page = template.content.firstElementChild.cloneNode(true)

    const layout = catalog.layouts[product.layout ?? 0]
    const purchase = layout.purchase

    function mount(placeholder, templateId) {
      const section = templateId && document.getElementById(templateId)

      if (section) {
        placeholder.replaceWith(section.content.cloneNode(true))
      } else {
        placeholder.remove()
      }
    }

    function renderGallery() {
      const gallery = page.querySelector('[data-product-gallery]')
      const mainPhoto = product.photos[0]

      if (!mainPhoto) {
        gallery.remove()
        return
      }

      const main = gallery.querySelector('[data-product-photo]')
      main.src = mainPhoto.src
      main.alt = mainPhoto.alt

      const sample = gallery.querySelector('[data-thumbnail-template]')
      const buttons = product.photos.map(({ src, alt }, index) => {
        const button = sample.content.firstElementChild.cloneNode(true)
        button.dataset.gallerySource = src
        button.dataset.galleryAlt = alt
        button.setAttribute('aria-label', 'Show product image ' + (index + 1))
        button.setAttribute('aria-pressed', String(index === 0))
        button.querySelector('img').src = src

        return button
      })

      sample.replaceWith(...buttons)
    }

    function renderRelated() {
      const related = page.querySelector('[data-related-products]')
      const sample = related.querySelector('[data-related-template]')

      const cards = product.relatedSlugs.flatMap((relatedSlug) => {
        if (!Object.hasOwn(catalog.products, relatedSlug)) {
          return []
        }

        const item = catalog.products[relatedSlug]
        const card = sample.content.firstElementChild.cloneNode(true)
        card.href = 'product.html?' + new URLSearchParams({ slug: relatedSlug })

        const image = card.querySelector('img')

        if (item.thumbnail) {
          image.src = item.thumbnail.src
          image.alt = item.thumbnail.alt
        } else {
          image.parentElement.remove()
        }

        card.querySelector('strong').textContent = item.name

        const price = card.querySelector('[data-sku-price]')
        price.textContent = item.price.label
        price.dataset.skuPrice = item.sku

        return [card]
      })

      if (cards.length) {
        sample.replaceWith(...cards)
      } else {
        related.remove()
      }
    }

    function renderPurchase() {
      const rail = page.querySelector('[data-product-purchase]')

      if (!purchase) {
        rail.remove()
        return
      }

      const panel = rail.querySelector('.product-purchase-panel')

      if (product.price.minorUnits !== null && purchase.limit) {
        panel.dataset.cartSku = product.sku
        panel.dataset.cartName = product.name
        panel.dataset.productUnitPrice = product.price.minorUnits
        panel.dataset.productQuantityLimit = purchase.limit

        const thumbnail = product.thumbnail ?? product.photos[0]

        if (thumbnail) {
          panel.dataset.cartThumbnail = thumbnail.src
        }
      }

      mount(panel.querySelector('[data-product-slot="purchaseAction"]'), purchase.action)

      if (purchase.checkoutUrl) {
        panel.querySelector('[data-cart-buy]').dataset.cartDestination = purchase.checkoutUrl
      }
    }

    function renderTextAndLinks() {
      const currency = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' })

      const text = {
        name: product.name,
        category: product.category,
        maker: product.maker,
        makerInitial: product.maker.trim().charAt(0).toUpperCase(),
        price: product.price.label,
        description: product.description,
        rating: product.rating,
        storeName: layout.storeName,
        delivery: layout.delivery,
        stock: purchase?.stock,
        payment: purchase?.payment,
        subtotal:
          product.price.minorUnits === null ? '—' : currency.format(product.price.minorUnits / 100),
      }

      const links = {
        store: layout.listingUrl,
        category: layout.listingUrl + '?' + new URLSearchParams({ collection: product.category }),
        collection: layout.listingUrl + '?collection=',
      }

      for (const node of page.querySelectorAll('[data-product-optional]')) {
        if (!text[node.dataset.productOptional]) {
          node.remove()
        }
      }

      for (const node of page.querySelectorAll('[data-product-text]')) {
        node.textContent = text[node.dataset.productText] ?? ''
      }

      for (const node of page.querySelectorAll('[data-product-link]')) {
        node.href = links[node.dataset.productLink]
      }
    }

    page.className = layout.className

    if (layout.style) {
      page.setAttribute('style', layout.style)
    }

    page.dataset.exportPage = 'product/' + slug
    page.querySelector('.product-detail-price').dataset.skuPrice = product.sku

    const bag = page.querySelector('[data-product-slot="bag"]')

    if (layout.bag) {
      mount(bag, layout.bag)
    } else {
      bag.parentElement.remove()
    }

    mount(page.querySelector('[data-product-slot="description"]'), layout.description)
    mount(page.querySelector('[data-product-slot="footer"]'), layout.footer)

    if (layout.reviews) {
      mount(page.querySelector('[data-default-reviews]'), layout.reviews)
    }

    renderGallery()
    renderPurchase()
    renderRelated()
    renderTextAndLinks()

    document.title = product.name
    fallback.replaceWith(page)
  } else {
    document.title = 'Product unavailable'
    fallback.hidden = false
  }
}
