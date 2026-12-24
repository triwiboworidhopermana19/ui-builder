<script setup lang="ts">
import { computed, ref, useId, useTemplateRef } from 'vue'
import type { CatalogProduct } from '@ui-builder/commerce/catalogProducts'

const props = defineProps<{
  products: CatalogProduct[]
  usage: ReadonlyMap<string, number>
}>()

const emit = defineEmits<{
  add: []
  edit: [product: CatalogProduct]
  insert: [id: string]
}>()

const dialog = useTemplateRef('dialog')
const dialogId = useId()
const query = ref('')

const matches = computed(() => {
  const terms = query.value.trim().toLowerCase().split(/\s+/)

  return props.products.filter(({ name, sku, maker, category }) => {
    const words = `${name} ${sku} ${maker} ${category}`.toLowerCase()

    return terms.every((term) => words.includes(term))
  })
})

function openCatalog() {
  query.value = ''
  dialog.value?.showModal()
}

function editProduct(product: CatalogProduct) {
  dialog.value?.close()
  emit('edit', product)
}

function insertProduct(id: string) {
  emit('insert', id)
  dialog.value?.close()
}

defineExpose({ openCatalog })
</script>

<template>
  <dialog
    ref="dialog"
    :aria-labelledby="`${dialogId}-catalog`"
    class="m-auto max-h-[calc(100dvh-1rem)] w-112 max-w-[calc(100%-1rem)] overflow-y-auto rounded-xl border border-edge bg-white p-4 text-ink shadow-xl backdrop:bg-black/35"
  >
    <section class="grid content-start gap-3">
      <div class="flex items-center justify-between gap-2">
        <h2 :id="`${dialogId}-catalog`" class="m-0 text-base font-semibold">Product catalog</h2>
        <div class="flex gap-2">
          <button type="button" class="toolbar-button" @click="emit('add')">Add product</button>
          <button type="button" class="toolbar-button" @click="dialog?.close()">Close</button>
        </div>
      </div>
      <input
        v-if="products.length"
        v-model="query"
        type="search"
        aria-label="Search products"
        placeholder="Search products"
        class="style-input min-w-0 px-2 py-1.5 text-sm"
      />
      <p v-if="!products.length" class="m-0 text-xs text-muted">
        Add a product here, or select an existing product card and save it to the catalog.
      </p>
      <p v-else-if="!matches.length" class="m-0 text-xs text-muted">No matching products.</p>
      <ul v-else class="m-0 grid list-none gap-2 p-0">
        <li
          v-for="product in matches"
          :key="product.id"
          class="grid gap-2 rounded-lg border border-edge p-2"
        >
          <div class="flex min-w-0 items-center gap-2">
            <img
              v-if="product.photo.source"
              :src="product.photo.source"
              class="aspect-square w-9 shrink-0 rounded bg-surface object-contain"
              alt=""
              referrerpolicy="no-referrer"
              loading="lazy"
            />
            <span class="min-w-0">
              <span class="block truncate text-sm font-semibold" :title="product.name">
                {{ product.name }}
              </span>
              <span
                v-if="product.category || product.sku"
                class="block truncate text-xs text-muted"
              >
                {{ [product.category, product.sku].filter(Boolean).join(' · ') }}
              </span>
              <span v-if="usage.has(product.id)" class="block text-xs text-muted">
                {{ usage.get(product.id) }}
                {{ usage.get(product.id) === 1 ? 'linked card' : 'linked cards' }}
              </span>
            </span>
          </div>
          <div class="flex flex-wrap gap-1.5">
            <button
              type="button"
              class="toolbar-button"
              :aria-label="`Edit ${product.name}`"
              @click="editProduct(product)"
            >
              Edit
            </button>
            <button
              type="button"
              class="toolbar-button"
              :aria-label="`Insert ${product.name} card`"
              @click="insertProduct(product.id)"
            >
              Insert card
            </button>
          </div>
        </li>
      </ul>
    </section>
  </dialog>
</template>
