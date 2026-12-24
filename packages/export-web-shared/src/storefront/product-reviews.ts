import type { ExportPage } from '@ui-builder/codegen'
import type { LayoutNode } from '@ui-builder/core/layout'
import { summarizeProductReviews } from '@ui-builder/commerce/marketplaceLayers'
import { element as el } from '../markup.ts'
import type { ExportRenderer } from '../render.ts'

export function renderProductReviews(
  renderer: ExportRenderer,
  page: ExportPage,
  reviews: LayoutNode[],
) {
  const title = el('h2', { id: 'product-reviews-heading', tabindex: '-1' }, 'Customer reviews')
  const attrs = { class: 'product-feedback', 'aria-labelledby': 'product-reviews-heading' }

  if (!reviews.length) {
    return el(
      'section',
      attrs,
      title,
      el('p', { class: 'product-reviews-empty' }, 'No reviews yet.'),
    )
  }

  const { scores, average } = summarizeProductReviews(reviews)

  const topics = [...new Set(reviews.flatMap(({ props }) => props.reviewTopic?.trim() || []))].sort(
    (left, right) => {
      if (left === right) {
        return 0
      }
      return left < right ? -1 : 1
    },
  )

  const count = `${reviews.length} ${reviews.length === 1 ? 'review' : 'reviews'}`

  return el(
    'section',
    { ...attrs, 'data-product-reviews': '' },
    title,
    renderReviewSummary(scores, average, count, reviews.length),
    el(
      'div',
      { class: 'product-review-layout' },
      renderReviewFilters(scores, topics),
      renderReviewResults(renderer, page, reviews, scores, count),
    ),
  )
}

function renderReviewSummary(
  scores: ReturnType<typeof summarizeProductReviews>['scores'],
  average: string,
  count: string,
  reviewCount: number,
) {
  return el(
    'div',
    { class: 'product-review-summary' },
    el(
      'div',
      {},
      el(
        'p',
        { class: 'export-review-average' },
        el('span', { class: 'review-stars', 'aria-hidden': 'true' }, '★'),
        ` ${average}`,
        el('span', { class: 'muted small' }, ' / 5'),
      ),
      el('p', { class: 'export-review-count muted small' }, count),
    ),
    el(
      'ul',
      { class: 'export-rating-breakdown', 'aria-label': 'Rating breakdown' },
      ...scores.map((score) =>
        el(
          'li',
          { class: 'product-rating-row' },
          el(
            'span',
            {},
            `${score.value} `,
            el('span', { class: 'review-stars', 'aria-hidden': 'true' }, '★'),
          ),
          el('meter', {
            min: 0,
            max: reviewCount,
            value: score.count,
            'aria-label': `${score.value}-star reviews`,
          }),
          el('span', {}, String(score.count)),
        ),
      ),
    ),
  )
}

function renderReviewFilters(
  scores: ReturnType<typeof summarizeProductReviews>['scores'],
  topics: string[],
) {
  const option = (value: string, label: string) => el('option', { value }, label)

  return el(
    'fieldset',
    { class: 'product-review-filters' },
    el('legend', {}, 'Filter reviews'),
    el(
      'label',
      {},
      'Rating',
      el(
        'select',
        { 'data-review-rating': '' },
        option('', 'All ratings'),
        ...scores.map((score) =>
          option(String(score.value), `${score.value} stars (${score.count})`),
        ),
      ),
    ),
    topics.length > 0 &&
      el(
        'label',
        {},
        'Topic',
        el(
          'select',
          { 'data-review-topic': '' },
          option('', 'All topics'),
          ...topics.map((topic) => option(topic, topic)),
        ),
      ),
    el(
      'label',
      { class: 'export-review-photo-filter' },
      el('input', { type: 'checkbox', 'data-review-photo': '' }),
      ' With photos',
    ),
    el(
      'button',
      { type: 'button', class: 'product-text-link', 'data-review-clear': '', hidden: true },
      'Clear filters',
    ),
  )
}

function renderReviewResults(
  renderer: ExportRenderer,
  page: ExportPage,
  reviews: LayoutNode[],
  scores: ReturnType<typeof summarizeProductReviews>['scores'],
  count: string,
) {
  const option = (value: string, label: string) => el('option', { value }, label)

  const reviewRows = reviews.map((node, index) =>
    el(
      'div',
      {
        class: 'export-review-row',
        'data-review-row': '',
        'data-rating': node.props.reviewRating ?? '5',
        'data-topic': node.props.reviewTopic?.trim() ?? '',
        'data-date': node.props.reviewDate ?? '',
        'data-has-photo': renderer.asset(page, node.props.imageSource) ? '' : undefined,
        hidden: index >= 3 || undefined,
      },
      renderer.renderInlineLayer(page, node, { includeReviewActions: true }),
    ),
  )

  return el(
    'div',
    { class: 'export-review-results' },
    el(
      'div',
      { class: 'export-review-results-toolbar' },
      el('p', { class: 'muted small', 'data-review-count': '', role: 'status' }, count),
      el(
        'label',
        { class: 'product-review-sort' },
        'Sort by',
        el(
          'select',
          { 'data-review-sort': '' },
          option('helpful', 'Most helpful'),
          option('newest', 'Newest'),
          option('highest', 'Highest rating'),
        ),
      ),
    ),
    el(
      'p',
      { class: 'muted small', 'data-review-empty': '', hidden: true },
      'No reviews match these filters.',
    ),
    el('div', { class: 'export-review-results', 'data-review-list': '' }, ...reviewRows),
    renderReviewPagination(reviews.length),
  )
}

function renderReviewPagination(reviewCount: number) {
  return el(
    'nav',
    {
      class: 'product-review-pagination',
      'aria-label': 'Review pages',
      'data-review-pagination': '',
      hidden: reviewCount <= 3 || undefined,
    },
    el(
      'button',
      {
        type: 'button',
        class: 'product-toolbar-button',
        'data-review-step': '-1',
        disabled: true,
      },
      'Previous',
    ),
    el(
      'span',
      { class: 'muted small', 'data-review-page': '' },
      `Page 1 of ${Math.ceil(reviewCount / 3)}`,
    ),
    el(
      'button',
      { type: 'button', class: 'product-toolbar-button', 'data-review-step': '1' },
      'Next',
    ),
  )
}

export function renderProductReview(
  renderer: ExportRenderer,
  page: ExportPage,
  node: LayoutNode,
  canMarkHelpful?: boolean,
) {
  const { text, description, reviewRating, imageSource, reviewDate, exampleReview, reviewTopic } =
    node.props

  const rating = Number(reviewRating ?? 5)
  const photo = renderer.asset(page, imageSource)

  const author = description || 'Guest'
  const initials = description?.trim().charAt(0).toUpperCase() || 'G'

  return el(
    'article',
    { class: 'export-review-card' },
    el(
      'div',
      { class: 'export-review-meta' },
      el(
        'span',
        { class: 'review-stars', 'aria-label': `${rating} out of 5 stars`, role: 'img' },
        el(
          'span',
          { 'aria-hidden': 'true' },
          '★'.repeat(rating),
          el('span', { class: 'review-stars-empty' }, '★'.repeat(5 - rating)),
        ),
      ),
      reviewDate ? el('time', { datetime: reviewDate, class: 'muted' }, reviewDate) : undefined,
    ),
    el(
      'div',
      { class: 'export-review-meta' },
      el('span', { class: 'product-review-initial', 'aria-hidden': 'true' }, initials),
      el('strong', {}, author),
      exampleReview ? el('small', { class: 'muted' }, 'Example review') : undefined,
    ),
    el('p', { class: 'export-review-copy' }, text),
    photo ? el('img', { src: photo, alt: 'Photo attached to review', loading: 'lazy' }) : undefined,
    (reviewTopic || canMarkHelpful) &&
      el(
        'div',
        { class: 'export-review-meta export-review-actions' },
        reviewTopic ? el('span', { class: 'product-review-topic' }, reviewTopic) : undefined,
        canMarkHelpful &&
          el(
            'button',
            {
              type: 'button',
              class: 'product-helpful',
              'aria-pressed': 'false',
              'data-review-helpful': '',
            },
            'Helpful',
          ),
      ),
  )
}
