<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import type { LayoutNode } from '@ui-builder/core/layout'
import { getLayerAppearance, layerRenderStyles } from '@ui-builder/core/layerStyle'
import { summarizeProductReviews } from '@ui-builder/commerce/marketplaceLayers'
import ProductReviewBlock from '../blocks/ProductReviewBlock.vue'

const props = defineProps<{ reviews: LayoutNode[]; viewportWidth: number }>()
const rating = ref('')
const topic = ref('')
const photoOnly = ref(false)
const sort = ref('helpful')
const page = ref(1)
const helpful = ref(new Set<string>())
const pageSize = 3
const topics = computed(() =>
  [...new Set(props.reviews.flatMap(({ props }) => props.reviewTopic?.trim() || []))].sort(
    (a, b) => {
      if (a === b) return 0
      return a < b ? -1 : 1
    },
  ),
)
const summary = computed(() => summarizeProductReviews(props.reviews))
function reviewStyles(review: LayoutNode) {
  return layerRenderStyles(getLayerAppearance(review.style, props.viewportWidth), true)
}
const filtered = computed(() =>
  props.reviews
    .filter(
      ({ props }) =>
        (!rating.value || props.reviewRating === rating.value) &&
        (!topic.value || props.reviewTopic?.trim() === topic.value) &&
        (!photoOnly.value || Boolean(props.imageSource)),
    )
    .sort((a, b) => {
      if (sort.value === 'newest')
        return (b.props.reviewDate ?? '').localeCompare(a.props.reviewDate ?? '')
      if (sort.value === 'highest')
        return Number(b.props.reviewRating) - Number(a.props.reviewRating)
      return Number(helpful.value.has(b.id)) - Number(helpful.value.has(a.id))
    }),
)
const pages = computed(() => Math.max(1, Math.ceil(filtered.value.length / pageSize)))
const visible = computed(() =>
  filtered.value.slice((page.value - 1) * pageSize, page.value * pageSize),
)
watch([rating, topic, photoOnly, sort], () => (page.value = 1))
watch(pages, (count) => (page.value = Math.min(page.value, count)))

function clearFilters() {
  rating.value = ''
  topic.value = ''
  photoOnly.value = false
}

function toggleHelpful(id: string) {
  if (helpful.value.has(id)) helpful.value.delete(id)
  else helpful.value.add(id)
}
</script>

<template>
  <section class="product-feedback" aria-labelledby="product-reviews-heading">
    <h2
      id="product-reviews-heading"
      tabindex="-1"
      class="m-0 text-2xl font-semibold tracking-tight focus:outline-none"
    >
      Customer reviews
    </h2>
    <p v-if="!reviews.length" class="product-reviews-empty">No reviews yet.</p>
    <template v-else>
      <div class="product-review-summary">
        <div>
          <p class="m-0 text-4xl font-semibold tracking-tight">
            <span class="review-stars" aria-hidden="true">★</span> {{ summary.average
            }}<span class="text-sm font-normal text-muted"> / 5</span>
          </p>
          <p class="mt-1 mb-0 text-sm text-muted">
            {{ reviews.length }} {{ reviews.length === 1 ? 'review' : 'reviews' }}
          </p>
        </div>
        <ul class="m-0 grid list-none gap-1.5 p-0" aria-label="Rating breakdown">
          <li v-for="score in summary.scores" :key="score.value" class="product-rating-row">
            <span>{{ score.value }} <span class="review-stars" aria-hidden="true">★</span></span>
            <meter
              min="0"
              :max="reviews.length"
              :value="score.count"
              :aria-label="`${score.value}-star reviews`"
            ></meter>
            <span>{{ score.count }}</span>
          </li>
        </ul>
      </div>
      <div class="product-review-layout">
        <fieldset class="product-review-filters">
          <legend class="px-1 text-sm font-semibold">Filter reviews</legend>
          <label class="grid gap-1">
            Rating
            <select v-model="rating">
              <option value="">All ratings</option>
              <option
                v-for="score in summary.scores"
                :key="score.value"
                :value="String(score.value)"
              >
                {{ score.value }} stars ({{ score.count }})
              </option>
            </select>
          </label>
          <label v-if="topics.length" class="grid gap-1">
            Topic
            <select v-model="topic">
              <option value="">All topics</option>
              <option v-for="option in topics" :key="option" :value="option">{{ option }}</option>
            </select>
          </label>
          <label class="flex items-center gap-2"
            ><input v-model="photoOnly" type="checkbox" /> With photos</label
          >
          <button
            v-if="rating || topic || photoOnly"
            type="button"
            class="product-text-link justify-self-start"
            @click="clearFilters"
          >
            Clear filters
          </button>
        </fieldset>
        <div class="grid min-w-0 content-start gap-4">
          <div class="flex flex-wrap items-center justify-between gap-2">
            <p class="m-0 text-sm text-muted" role="status">
              {{ filtered.length }} {{ filtered.length === 1 ? 'review' : 'reviews' }}
            </p>
            <label class="product-review-sort">
              Sort by
              <select v-model="sort">
                <option value="helpful">Most helpful</option>
                <option value="newest">Newest</option>
                <option value="highest">Highest rating</option>
              </select>
            </label>
          </div>
          <p v-if="!visible.length" class="m-0 text-sm text-muted">
            No reviews match these filters.
          </p>
          <div
            v-for="review in visible"
            :key="review.id"
            class="border-b border-edge pb-4"
            :style="reviewStyles(review).box"
          >
            <div class="layer-motion" :style="reviewStyles(review).surface">
              <ProductReviewBlock
                v-bind="review.props"
                :style="[reviewStyles(review).component, reviewStyles(review).custom]"
              >
                <template #actions>
                  <button
                    type="button"
                    class="product-helpful"
                    :aria-pressed="helpful.has(review.id)"
                    @click="toggleHelpful(review.id)"
                  >
                    Helpful
                  </button>
                </template>
              </ProductReviewBlock>
            </div>
          </div>
          <nav v-if="pages > 1" class="product-review-pagination" aria-label="Review pages">
            <button type="button" class="toolbar-button" :disabled="page <= 1" @click="page--">
              Previous
            </button>
            <span class="text-sm text-muted">Page {{ page }} of {{ pages }}</span>
            <button type="button" class="toolbar-button" :disabled="page >= pages" @click="page++">
              Next
            </button>
          </nav>
        </div>
      </div>
    </template>
  </section>
</template>
