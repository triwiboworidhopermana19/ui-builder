<script setup lang="ts">
import { useCommerceRenderers } from '../../commerce-renderers'
import { inject, ref, watch } from 'vue'
import { shoppingBagButtonProps } from '@ui-builder/commerce/marketplaceLayers'
import { storefrontKey } from '../storefront'
import { WorkspaceIcon } from '@ui-builder/vue-runtime/icons'

defineProps<{ text: string; description?: string }>()

const storefront = inject(storefrontKey)
const search = ref(storefront?.query.value ?? '')
if (storefront) watch(storefront.query, (value) => (search.value = value))

function submitSearch(event: Event) {
  if (!storefront?.catalogId.value) return
  storefront.category.value = ''
  storefront.query.value = search.value
  const control = event.currentTarget as HTMLElement
  control.ownerDocument.querySelector<HTMLElement>('[data-storefront-catalog]')?.focus()
}
const { Button } = useCommerceRenderers()
</script>

<template>
  <header
    class="grid min-w-0 grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 gap-y-3 rounded-xl border border-edge bg-[#f9faf6] p-3 min-[641px]:grid-cols-[auto_minmax(0,1fr)_auto] min-[641px]:px-4"
  >
    <div class="flex min-w-0 items-center gap-2 text-[#244537]">
      <span class="grid size-9 shrink-0 place-items-center rounded-lg bg-[#244537] text-white">
        <WorkspaceIcon name="storefront" class="size-5" />
      </span>
      <h1 class="m-0 min-w-0 text-base leading-tight font-bold min-[641px]:text-lg">{{ text }}</h1>
    </div>

    <div
      class="order-last col-span-2 flex min-w-0 items-stretch overflow-hidden rounded-lg border border-field-edge bg-white focus-within:outline-2 focus-within:outline-accent min-[641px]:order-none min-[641px]:col-span-1"
      role="search"
    >
      <input
        v-model="search"
        type="search"
        aria-label="Search marketplace"
        :placeholder="description"
        :disabled="!storefront?.preview.value || !storefront?.catalogId.value"
        class="min-w-0 flex-1 border-0 bg-white px-3 text-sm outline-none"
        @keydown.enter.prevent="submitSearch"
      />
      <button
        type="button"
        aria-label="Search"
        :disabled="!storefront?.preview.value || !storefront?.catalogId.value"
        class="grid min-h-10 w-11 shrink-0 cursor-pointer place-items-center border-0 bg-[#244537] text-white hover:bg-[#365e4c]"
        @click="submitSearch"
      >
        <WorkspaceIcon name="search" class="size-5" />
      </button>
    </div>

    <component :is="Button" v-bind="shoppingBagButtonProps()" />
  </header>
</template>
