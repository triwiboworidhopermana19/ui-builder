<script setup lang="ts">
withDefaults(
  defineProps<{
    text: string
    description?: string
    reviewRating?: string
    reviewDate?: string
    reviewTopic?: string
    imageSource?: string
    exampleReview?: boolean
  }>(),
  { reviewRating: '5' },
)
</script>

<template>
  <article class="grid gap-2.5">
    <div class="flex flex-wrap items-center gap-2 text-sm">
      <span class="review-stars" :aria-label="`${reviewRating} out of 5 stars`" role="img">
        <span aria-hidden="true"
          >{{ '★'.repeat(Number(reviewRating))
          }}<span class="review-stars-empty">{{ '★'.repeat(5 - Number(reviewRating)) }}</span></span
        >
      </span>
      <time v-if="reviewDate" :datetime="reviewDate" class="text-muted">{{ reviewDate }}</time>
    </div>
    <div class="flex flex-wrap items-center gap-2 text-sm">
      <span class="product-review-initial" aria-hidden="true">{{
        description?.trim().charAt(0).toUpperCase() || 'G'
      }}</span>
      <strong>{{ description || 'Guest' }}</strong>
      <span v-if="exampleReview" class="text-xs text-muted">Example review</span>
    </div>
    <p class="m-0 text-sm leading-relaxed whitespace-pre-wrap">{{ text }}</p>
    <img
      v-if="imageSource"
      :src="imageSource"
      alt="Photo attached to review"
      class="size-20 rounded-lg border border-edge object-cover"
      loading="lazy"
      referrerpolicy="no-referrer"
    />
    <div v-if="$slots.actions || reviewTopic" class="flex flex-wrap items-center gap-3">
      <span v-if="reviewTopic" class="product-review-topic">{{ reviewTopic }}</span>
      <slot name="actions" />
    </div>
  </article>
</template>
