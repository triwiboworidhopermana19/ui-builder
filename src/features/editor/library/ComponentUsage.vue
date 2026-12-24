<script setup lang="ts">
import { useId } from 'vue'
import { WorkspaceIcon } from '@ui-builder/vue-runtime/icons'
import type { PageUsage } from './project-usage'

defineProps<{
  name: string
  pages: PageUsage[]
  showCopies?: boolean
  expanded?: boolean
}>()
const emit = defineEmits<{ openPage: [page: PageUsage] }>()
const usageId = useId()
</script>

<template>
  <div role="group" :aria-label="`Usage for ${name}`" class="min-w-0 text-xs text-muted">
    <details v-if="pages.length" :open="expanded" class="group min-w-0 rounded-md bg-control">
      <summary
        class="flex cursor-pointer list-none items-center justify-between gap-2 rounded-md px-2 py-1.5 font-medium text-ink [&::-webkit-details-marker]:hidden"
      >
        Used on {{ pages.length }} {{ pages.length === 1 ? 'page' : 'pages' }}
        <WorkspaceIcon name="chevron" class="size-3 shrink-0 text-muted group-open:rotate-90" />
      </summary>
      <ul class="m-0 max-h-36 list-none overflow-y-auto border-t border-edge p-1">
        <li v-for="page in pages" :key="page.id">
          <button
            type="button"
            class="flex w-full cursor-pointer appearance-none items-center gap-2 rounded border-0 bg-transparent px-1.5 py-1 text-left hover:bg-white focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-accent"
            :aria-label="`Open ${page.name} on canvas`"
            :aria-describedby="showCopies ? `${usageId}-copies-${page.id}` : undefined"
            @click="emit('openPage', page)"
          >
            <span class="min-w-0 flex-1">
              <span class="block truncate font-medium text-ink" :title="page.name">{{
                page.name
              }}</span>
              <span class="block truncate text-[0.6875rem]" :title="`/${page.slug}`"
                >/{{ page.slug }}</span
              >
            </span>
            <span
              v-if="showCopies"
              :id="`${usageId}-copies-${page.id}`"
              class="shrink-0 text-[0.6875rem]"
            >
              {{ page.copies }} {{ page.copies === 1 ? 'copy' : 'copies' }}
            </span>
            <WorkspaceIcon name="chevron" class="size-3 shrink-0 text-accent" />
          </button>
        </li>
      </ul>
    </details>
    <p v-else class="m-0">Not used on any page.</p>
  </div>
</template>
