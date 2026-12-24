import type { RuntimeContext } from './types.ts'

/* Product review filters, sorting, and pagination. */
export default function mountReviews({ root, listen, list, inputs }: RuntimeContext) {
  function mountProductReviews(reviews: HTMLElement) {
    const find = <T extends HTMLElement = HTMLElement>(query: string) =>
      reviews.querySelector<T>(query)

    const listNode = find('[data-review-list]')

    if (!listNode) {
      return
    }

    const rows = [...listNode.children]
      .filter((node) => node instanceof HTMLElement)
      .map((node) => ({
        node,
        rating: inputs.rating(node.dataset.rating),
        date: inputs.date(node.dataset.date),
      }))

    const rating = find<HTMLSelectElement>('[data-review-rating]')
    const topic = find<HTMLSelectElement>('[data-review-topic]')
    const photos = find<HTMLInputElement>('[data-review-photo]')
    const sort = find<HTMLSelectElement>('[data-review-sort]')
    const clear = find('[data-review-clear]')
    const previous = find<HTMLButtonElement>('[data-review-step="-1"]')
    const next = find<HTMLButtonElement>('[data-review-step="1"]')
    const empty = find('[data-review-empty]')
    const count = find('[data-review-count]')
    const pagination = find('[data-review-pagination]')
    const pageNumber = find('[data-review-page]')
    let page = 1

    const helpful = (row: (typeof rows)[number]) =>
      row.node.querySelector('[data-review-helpful]')?.getAttribute('aria-pressed') === 'true'

    const refresh = () => {
      const selectedRating = inputs.rating(rating?.value)
      const selectedTopic = topic?.value
      const photosOnly = photos?.checked
      const sortOrder = inputs.reviewSort(sort?.value)

      const filtered = rows
        .filter(
          ({ node, rating }) =>
            (selectedRating === undefined || rating === selectedRating) &&
            (!selectedTopic || node.dataset.topic === selectedTopic) &&
            (!photosOnly || node.hasAttribute('data-has-photo')),
        )
        .sort((a, b) => {
          if (sortOrder === 'newest') {
            return (b.date ?? Number.MIN_SAFE_INTEGER) - (a.date ?? Number.MIN_SAFE_INTEGER)
          }
          if (sortOrder === 'highest') {
            return (b.rating ?? 0) - (a.rating ?? 0)
          }

          return Number(helpful(b)) - Number(helpful(a))
        })

      const pages = Math.max(1, Math.ceil(filtered.length / 3))
      page = Math.max(1, Math.min(page, pages))
      const visible = new Set(filtered.slice((page - 1) * 3, page * 3))
      rows.forEach((row) => {
        row.node.hidden = !visible.has(row)
      })
      filtered.forEach(({ node }) => listNode.append(node))

      if (clear) {
        clear.hidden = !(selectedRating || selectedTopic || photosOnly)
      }
      if (empty) {
        empty.hidden = filtered.length > 0
      }
      if (count) {
        count.textContent = `${filtered.length} ${filtered.length === 1 ? 'review' : 'reviews'}`
      }
      if (pagination) {
        pagination.hidden = pages <= 1
      }
      if (pageNumber) {
        pageNumber.textContent = `Page ${page} of ${pages}`
      }
      if (previous) {
        previous.disabled = page === 1
      }
      if (next) {
        next.disabled = page === pages
      }
    }
    listen(reviews, 'change', () => {
      page = 1
      refresh()
    })
    listen(reviews, 'click', (event) => {
      const button = event.target instanceof Element ? event.target.closest('button') : null

      if (!button || button.closest('[data-product-reviews]') !== reviews) {
        return
      }
      if (button === clear) {
        if (rating) {
          rating.value = ''
        }
        if (topic) {
          topic.value = ''
        }
        if (photos) {
          photos.checked = false
        }

        page = 1
      } else if ('reviewStep' in button.dataset) {
        const step = inputs.step(button.dataset.reviewStep)

        if (step === undefined) {
          return
        }

        page += step
      } else if ('reviewHelpful' in button.dataset) {
        button.setAttribute('aria-pressed', String(button.getAttribute('aria-pressed') !== 'true'))
      } else {
        return
      }

      refresh()
    })
  }

  list(root, '[data-product-reviews]').forEach(mountProductReviews)
}
