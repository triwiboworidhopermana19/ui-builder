<script setup lang="ts">
import { computed, inject, reactive } from 'vue'
import { maxBagQuantity } from '@ui-builder/commerce/shoppingBag'
import { formatMoney } from '../checkout/usePrototypeCommerce'
import { storefrontKey } from '../storefront'

defineProps<{ text: string }>()
const storefront = inject(storefrontKey)
const cart = computed(() => storefront?.cart.value ?? [])
const failedThumbnails = reactive(new Set<string>())
</script>

<template>
  <div class="grid gap-3">
    <p v-if="!cart.length" class="m-0 text-sm text-muted">{{ text }}</p>
    <ul v-else class="m-0 grid list-none gap-3 p-0">
      <li
        v-for="item in cart"
        :key="item.sku"
        class="flex items-start gap-3 rounded-lg border border-edge bg-control p-3 text-sm"
      >
        <img
          v-if="item.thumbnail && !failedThumbnails.has(item.thumbnail)"
          :key="item.thumbnail"
          :src="item.thumbnail"
          alt=""
          width="64"
          height="64"
          loading="lazy"
          referrerpolicy="no-referrer"
          class="shopping-bag-thumbnail"
          @error="failedThumbnails.add(item.thumbnail)"
        />
        <div class="grid min-w-0 flex-1 gap-2">
          <div class="flex flex-wrap justify-between gap-x-2">
            <strong>{{ item.name }}</strong>
            <span>{{ formatMoney(item.price * item.quantity) }}</span>
          </div>
          <div class="flex flex-wrap items-center gap-2">
            <button
              type="button"
              :aria-label="`Remove one ${item.name}`"
              class="toolbar-button size-9 p-0"
              :disabled="!storefront?.preview.value"
              @click="storefront?.changeQuantity(item.sku, -1)"
            >
              −
            </button>
            <span class="min-w-5 text-center tabular-nums">{{ item.quantity }}</span>
            <button
              type="button"
              :aria-label="`Add one ${item.name}`"
              class="toolbar-button size-9 p-0"
              :disabled="
                !storefront?.preview.value || item.quantity >= Math.min(item.stock, maxBagQuantity)
              "
              @click="storefront?.changeQuantity(item.sku, 1)"
            >
              +
            </button>
            <span v-if="item.quantity > item.stock" class="text-danger"
              >{{ item.stock }} available</span
            >
          </div>
        </div>
      </li>
    </ul>
  </div>
</template>
