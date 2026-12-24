<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref, watch } from 'vue'
import { fallbackPage, home, pages } from './routes'
{{runtimeImport}}
function readRoute() {
  return location.hash.startsWith('#/') ? location.hash.slice(2) : home
}

const route = ref(readRoute())
const current = computed(() => pages.get(route.value.split('?')[0]) ?? fallbackPage)
{{runtimeSetup}}
function navigate() {
  route.value = readRoute()
}

onMounted(() => {
  window.addEventListener('hashchange', navigate)

  watch(
    route,
    (_, previous) => {
{{beforeMount}}      document.title = current.value.title
{{mountRuntime}}      window.scrollTo(0, 0)

      if (previous !== undefined) {
        document.getElementById('main-content')?.focus({ preventScroll: true })
      }
    },
    { immediate: true, flush: 'post' },
  )
})

onUnmounted(() => {
  window.removeEventListener('hashchange', navigate)
{{unmountRuntime}}})
</script>

<template>
  <div{{rootAttributes}}>
    <component :is="current.component" :key="route" v-bind="current.props" />
  </div>
</template>
