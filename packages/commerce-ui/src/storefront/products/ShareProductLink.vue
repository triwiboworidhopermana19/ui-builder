<script setup lang="ts">
import { ref, useId, useTemplateRef } from 'vue'
import type { CatalogProduct, ProductCardNode } from '@ui-builder/commerce/catalogProducts'
import StoreIcon from '../StoreIcon.vue'
import { createProductShareUrl } from './product-share'

const props = defineProps<{ product: CatalogProduct; node: ProductCardNode; brand: string }>()
const id = useId()
const dialog = useTemplateRef('dialog')
const linkField = useTemplateRef('linkField')
const loading = ref(false)
const link = ref('')
const notice = ref('')
const error = ref('')

async function open() {
  dialog.value?.showModal()
  loading.value = true
  link.value = ''
  notice.value = ''
  error.value = ''
  try {
    link.value = await createProductShareUrl(props)
  } catch {
    error.value = 'Could not create a link for this product.'
  } finally {
    loading.value = false
  }
}

async function copy() {
  try {
    const clipboard = linkField.value?.ownerDocument.defaultView?.parent.navigator.clipboard
    if (!clipboard) throw new Error()
    await clipboard.writeText(link.value)
    notice.value = 'Link copied.'
  } catch {
    linkField.value?.focus()
    linkField.value?.select()
    notice.value = 'Link selected. Copy it with your browser or keyboard.'
  }
}
</script>

<template>
  <button type="button" class="product-toolbar-button" aria-label="Share product" @click="open">
    <StoreIcon name="share-2" />
    <span class="product-action-full">Share product</span>
    <span class="product-action-short">Share</span>
  </button>
  <dialog
    ref="dialog"
    :aria-labelledby="`${id}-title`"
    class="m-auto w-[min(92vw,30rem)] rounded-xl border border-edge bg-white p-4 text-ink shadow-xl backdrop:bg-black/35"
  >
    <div class="grid gap-3">
      <div class="flex items-center justify-between gap-2">
        <h2 :id="`${id}-title`" class="m-0 text-lg font-semibold">Share product</h2>
        <button type="button" autofocus class="toolbar-button" @click="dialog?.close()">
          Close
        </button>
      </div>
      <p class="m-0 text-sm text-muted">
        Anyone with the link can view this saved version of the product.
      </p>
      <p v-if="loading" class="m-0 text-sm" role="status">Creating link…</p>
      <p v-else-if="error" class="m-0 text-sm text-danger" role="alert">{{ error }}</p>
      <div v-else class="grid gap-2">
        <label class="grid gap-1 text-sm">
          Product link
          <input
            ref="linkField"
            :value="link"
            readonly
            class="min-w-0 rounded-md border border-edge px-2 py-1.5"
            @focus="linkField?.select()"
          />
        </label>
        <button type="button" class="toolbar-button justify-self-start" @click="copy">
          Copy link
        </button>
        <p v-if="notice" class="m-0 text-sm" role="status">{{ notice }}</p>
      </div>
    </div>
  </dialog>
</template>
