<script setup lang="ts">
import { useId } from 'vue'
import type { BlockProps } from '@ui-builder/project-preset/componentDefinitions'
import type { LayoutNode } from '@ui-builder/core/layout'
import type { BuilderPage } from '@ui-builder/project-preset'
import ButtonActionFields from './ButtonActionFields.vue'
import SearchBehaviorFields from './SearchBehaviorFields.vue'

type Changes = Pick<Partial<BlockProps>, 'action' | 'searchDelay' | 'searchTarget'>
defineProps<{
  node: LayoutNode
  pages: BuilderPage[]
  nodes: LayoutNode[]
  pageName: string
}>()
const emit = defineEmits<{ change: [value: Changes] }>()
const headingId = useId()
</script>

<template>
  <div class="inspector-sections">
    <section class="style-section" :aria-labelledby="headingId">
      <h3 :id="headingId" class="style-section-label">
        {{ node.type === 'button' ? 'Button action' : 'Search behavior' }}
      </h3>
      <div class="style-section-content">
        <ButtonActionFields
          v-if="node.type === 'button'"
          :node="node"
          :pages="pages"
          :nodes="nodes"
          :page-name="pageName"
          @change="emit('change', { action: $event })"
        />
        <SearchBehaviorFields
          v-else
          :settings="node.props"
          :nodes="nodes"
          @change="emit('change', $event)"
        />
      </div>
    </section>
  </div>
</template>
