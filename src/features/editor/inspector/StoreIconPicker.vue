<script setup lang="ts">
import { computed, ref, shallowRef, useId, useTemplateRef } from 'vue'
import { resolveStoreIcon, storeIconLabel, storeIconNames } from '@ui-builder/commerce/storeIcons'
import { StoreIcon } from '@ui-builder/commerce-ui/icons'
import { WorkspaceIcon } from '@ui-builder/vue-runtime/icons'

const props = defineProps<{ label: string; value: string; allowEmpty?: boolean }>()
const emit = defineEmits<{ change: [value: string] }>()
const dialog = useTemplateRef('dialog')
const search = useTemplateRef('search')
const results = useTemplateRef('results')
const query = ref('')
const browsing = ref(false)
const keywords = shallowRef<Record<string, string>>({})
const id = useId()

const current = computed(() =>
  props.allowEmpty && !props.value ? '' : resolveStoreIcon(props.value),
)

const icons = storeIconNames.map((name) => ({ name, label: storeIconLabel(name) }))

const matches = computed(() => {
  const text = query.value.trim().toLowerCase()

  if (!text) {
    return icons
  }

  const terms = text.split(/[\s-]+/).filter(Boolean)

  const matchingIcons = icons.filter(({ name, label }) => {
    const searchable = `${label.toLowerCase()} ${keywords.value[name]?.toLowerCase() ?? ''}`

    return terms.every((term) => searchable.includes(term))
  })

  const exact = matchingIcons.findIndex(
    ({ name, label }) => name === text || label.toLowerCase() === text,
  )

  if (exact > 0) {
    matchingIcons.unshift(...matchingIcons.splice(exact, 1))
  }

  return matchingIcons
})

function show() {
  query.value = ''
  browsing.value = true
  dialog.value?.showModal()

  if (results.value) {
    results.value.scrollTop = 0
  }

  search.value?.focus()
  void loadKeywords()
}

async function loadKeywords() {
  if (Object.keys(keywords.value).length) {
    return
  }

  try {
    keywords.value = (await import('./lucide-catalog.json')).default
  } catch {
    // Searching by icon name works while the optional search keywords are unavailable.
  }
}

function choose(name: string) {
  emit('change', name)
  dialog.value?.close()
}
</script>

<template>
  <div class="grid gap-1 text-sm">
    <span :id="`${id}-label`" class="style-field">{{ label }}</span>
    <button
      type="button"
      class="flex w-full items-center gap-2 rounded-md border border-field-edge bg-white px-2.5 py-2 text-left hover:bg-surface"
      aria-haspopup="dialog"
      :aria-labelledby="`${id}-label ${id}-value`"
      @click="show"
    >
      <StoreIcon v-if="current" :name="current" class="size-4 shrink-0" />
      <span :id="`${id}-value`" class="grow">{{ current ? storeIconLabel(current) : 'None' }}</span>
      <WorkspaceIcon name="chevron" class="text-muted" />
    </button>

    <dialog
      ref="dialog"
      :aria-labelledby="`${id}-title`"
      class="icon-dialog m-auto w-[48rem] max-w-[calc(100%-1rem)] overflow-hidden rounded-xl border border-edge bg-white text-ink shadow-xl backdrop:bg-black/35"
      @close="browsing = false"
    >
      <div class="flex h-full min-h-0 flex-col">
        <header class="grid gap-3 border-b border-edge p-3 sm:p-5">
          <div class="flex items-center justify-between gap-3">
            <h2 :id="`${id}-title`" class="m-0 text-lg font-semibold">Choose an icon</h2>
            <button
              type="button"
              class="toolbar-button"
              aria-label="Close icon picker"
              @click="dialog?.close()"
            >
              <WorkspaceIcon name="close" />
            </button>
          </div>
          <input
            ref="search"
            v-model="query"
            type="search"
            aria-label="Search icons"
            placeholder="Search icons"
            class="w-full min-w-0 rounded-md border border-field-edge px-3 py-2"
            @input="results && (results.scrollTop = 0)"
            @keydown.down.prevent="results?.querySelector('button')?.focus()"
            @keydown.enter.prevent="matches[0] && choose(matches[0].name)"
          />
          <div class="flex min-h-8 items-center justify-between gap-2 text-xs">
            <p class="m-0 text-muted" role="status">
              {{ matches.length.toLocaleString() }} {{ matches.length === 1 ? 'icon' : 'icons' }}
            </p>
            <button
              v-if="allowEmpty && current"
              type="button"
              class="toolbar-button"
              @click="choose('')"
            >
              Remove icon
            </button>
          </div>
        </header>
        <div ref="results" class="min-h-0 grow overflow-y-auto overscroll-contain p-3 sm:p-5">
          <ul v-if="browsing && matches.length" class="icon-grid m-0 list-none p-0">
            <li v-for="{ name, label: iconLabel } in matches" :key="name">
              <button
                type="button"
                class="icon-option grid w-full justify-items-center gap-1.5 rounded-lg border border-edge px-1 py-2 text-center text-xs hover:border-accent hover:bg-surface aria-pressed:border-accent aria-pressed:bg-surface aria-pressed:text-accent"
                :aria-pressed="name === current"
                :title="iconLabel"
                @click="choose(name)"
              >
                <StoreIcon :name="name" class="size-6" />
                <span class="w-full truncate">{{ iconLabel }}</span>
              </button>
            </li>
          </ul>
          <p v-else-if="browsing" class="m-0 py-7 text-center text-muted">No icons found.</p>
        </div>
      </div>
    </dialog>
  </div>
</template>

<style scoped>
.icon-dialog {
  height: min(42rem, calc(100dvh - 1rem));
}

.icon-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(min(100%, 6rem), 1fr));
  gap: 0.5rem;
}

.icon-grid li {
  min-width: 0;
  content-visibility: auto;
  contain-intrinsic-height: 4rem;
}

.icon-option {
  min-height: 4rem;
}
</style>
