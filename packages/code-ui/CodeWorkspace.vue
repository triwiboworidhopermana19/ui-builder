<script setup lang="ts">
import { h, shallowRef, watch, type VNode } from 'vue'
import { mountCodeWorkspace } from './code-workspace-runtime.js'
import { renderCodeWorkspace, type CodeWorkspaceProps } from './render-code-workspace.ts'

const props = defineProps<CodeWorkspaceProps>()
const surface = shallowRef<HTMLElement | null>(null)

const Workspace = () =>
  renderCodeWorkspace<VNode>(props, (tag, attrs, ...children) => {
    const path = attrs['data-file-path'] ?? attrs['data-workspace-panel']
    const ref = attrs.class === 'ui-code-workspace' ? surface : undefined

    return h(tag, { ...attrs, ref, key: typeof path === 'string' ? path : undefined }, children)
  })

watch(
  [surface, () => props.text],
  ([root], _previous, onCleanup) => {
    if (root) {
      const controller = new AbortController()
      mountCodeWorkspace({ root, signal: controller.signal })
      onCleanup(() => controller.abort())
    }
  },
  { flush: 'post' },
)
</script>

<template>
  <Workspace />
</template>
