<script setup lang="ts">
import { computed, nextTick, ref, useId, useTemplateRef } from 'vue'
import { newCatalogProduct, type CatalogProduct } from '@ui-builder/commerce/catalogProducts'

const props = defineProps<{
  products: CatalogProduct[]
  usage: ReadonlyMap<string, number>
  save: (product: CatalogProduct, cardId?: string) => string | undefined
  remove: (id: string) => true | undefined
}>()

const dialog = useTemplateRef('dialog')
const nameField = useTemplateRef('nameField')
const dialogId = useId()
const draft = ref<CatalogProduct>()
const attaching = ref<string>()
const editing = ref(false)
const error = ref('')

const linkedCount = computed(() => (draft.value ? (props.usage.get(draft.value.id) ?? 0) : 0))

const fields = [
  { key: 'sku', label: 'Store SKU' },
  { key: 'maker', label: 'Maker' },
  { key: 'category', label: 'Category' },
  { key: 'price', label: 'Fallback price' },
  { key: 'badge', label: 'Badge text' },
] as const

function open(product?: CatalogProduct, cardId?: string) {
  editing.value = Boolean(product && props.products.some((entry) => entry.id === product.id))
  draft.value = product
    ? {
        ...product,
        photo: { ...product.photo },
        gallery: product.gallery.map((photo) => ({ ...photo })),
      }
    : newCatalogProduct(crypto.randomUUID())
  attaching.value = cardId
  error.value = ''
  dialog.value?.showModal()
  void nextTick(() => nameField.value?.focus())
}

function submit() {
  if (!draft.value) {
    return
  }

  const product = {
    ...draft.value,
    gallery: draft.value.gallery.filter(({ source }) => source.trim()),
  }
  error.value = props.save(product, attaching.value) ?? ''

  if (!error.value) {
    close()
  }
}

function removeProduct() {
  if (draft.value && props.remove(draft.value.id)) {
    close()
  }
}

function close() {
  dialog.value?.close()
}

defineExpose({ open })
</script>

<template>
  <dialog
    ref="dialog"
    :aria-labelledby="dialogId"
    class="m-auto max-h-[calc(100dvh-1rem)] w-144 max-w-[calc(100%-1rem)] overflow-y-auto rounded-xl border border-edge bg-white p-4 text-ink shadow-xl backdrop:bg-black/35 sm:p-6"
  >
    <form v-if="draft" class="grid gap-4 text-sm" @submit.prevent="submit">
      <div>
        <h2 :id="dialogId" class="m-0 text-xl font-semibold">
          {{ editing ? 'Edit product' : 'Add product' }}
        </h2>
        <p class="mt-1 mb-0 text-xs text-muted">
          Product details apply to every linked card. The store SKU connects to checkout price and
          stock.
        </p>
      </div>
      <label class="grid gap-1">
        Product name
        <input
          ref="nameField"
          v-model="draft.name"
          class="style-input min-w-0 p-2"
          required
          maxlength="128"
        />
      </label>
      <label class="grid gap-1">
        Product URL slug
        <input
          v-model.trim="draft.slug"
          class="style-input min-w-0 p-2"
          pattern="[a-z0-9]+(-[a-z0-9]+)*"
          maxlength="80"
          placeholder="Generated from the product name"
        />
      </label>
      <div class="grid gap-3 sm:grid-cols-2">
        <label v-for="field in fields" :key="field.key" class="grid gap-1">
          {{ field.label }}
          <input
            v-model="draft[field.key]"
            class="style-input min-w-0 p-2"
            :data-guide-control="field.key === 'price' ? 'product-price' : undefined"
            maxlength="128"
          />
        </label>
      </div>
      <label class="grid gap-1">
        Description
        <textarea
          v-model="draft.description"
          class="style-input min-w-0 p-2"
          rows="3"
          maxlength="12000"
        ></textarea>
      </label>
      <fieldset class="grid gap-2 rounded-lg border border-edge p-3">
        <legend class="px-1 font-semibold">Main photo</legend>
        <label class="grid gap-1">
          Image URL or path
          <input
            v-model="draft.photo.source"
            class="style-input min-w-0 p-2"
            inputmode="url"
            maxlength="2048"
          />
        </label>
        <label class="grid gap-1">
          Alternative text
          <input v-model="draft.photo.alt" class="style-input min-w-0 p-2" maxlength="256" />
        </label>
      </fieldset>
      <fieldset class="grid gap-2 rounded-lg border border-edge p-3">
        <legend class="px-1 font-semibold">Product gallery</legend>
        <div
          v-for="(photo, index) in draft.gallery"
          :key="index"
          class="grid gap-2 border-b border-edge pb-2"
        >
          <label class="grid gap-1">
            Photo {{ index + 1 }} URL or path
            <input
              v-model="photo.source"
              class="style-input min-w-0 p-2"
              inputmode="url"
              maxlength="2048"
            />
          </label>
          <label class="grid gap-1">
            Photo {{ index + 1 }} alternative text
            <input v-model="photo.alt" class="style-input min-w-0 p-2" maxlength="256" />
          </label>
          <button
            type="button"
            class="toolbar-button justify-self-start"
            :aria-label="`Remove gallery photo ${index + 1}`"
            @click="draft.gallery.splice(index, 1)"
          >
            Remove photo
          </button>
        </div>
        <button
          v-if="draft.gallery.length < 8"
          type="button"
          class="toolbar-button justify-self-start"
          @click="draft.gallery.push({ source: '', alt: '' })"
        >
          Add gallery photo
        </button>
      </fieldset>
      <p v-if="error" class="m-0 text-sm text-danger" role="alert">{{ error }}</p>
      <div class="flex flex-wrap justify-end gap-2">
        <button
          v-if="editing && !linkedCount"
          type="button"
          class="toolbar-button mr-auto text-danger"
          @click="removeProduct"
        >
          Remove product
        </button>
        <button type="button" class="toolbar-button" @click="close">Cancel</button>
        <button
          type="submit"
          class="toolbar-button bg-accent text-white hover:bg-accent"
          data-guide-control="save-product"
        >
          Save product
        </button>
      </div>
    </form>
  </dialog>
</template>
