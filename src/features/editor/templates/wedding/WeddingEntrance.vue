<script setup lang="ts">
import { onMounted, onUnmounted, useTemplateRef } from 'vue'
import { libraryImageUrl } from '../../library/library-image-url'
import { mountWeddingEntrance } from './wedding-entrance-runtime'

const props = defineProps<{
  text: string
  venueArt: string
  doorArt: string
  artDescription: string
  entranceMotion: string
  animateScenes: boolean
}>()

const entrance = useTemplateRef('entrance')
const lifecycle = new AbortController()
onMounted(() => {
  if (entrance.value) {
    mountWeddingEntrance({ root: entrance.value, signal: lifecycle.signal })
  }
})
onUnmounted(() => lifecycle.abort())
</script>

<template>
  <div
    ref="entrance"
    class="wedding-entrance"
    lang="id"
    data-wedding-state="closed"
    :data-wedding-motion="props.entranceMotion"
    :data-wedding-scenes="String(props.animateScenes)"
  >
    <div class="wedding-entrance-stage">
      <img
        v-if="props.venueArt"
        :src="libraryImageUrl(props.venueArt)"
        :alt="props.artDescription"
      />
      <div class="wedding-entrance-light" aria-hidden="true"></div>
      <div class="wedding-door wedding-door-left" aria-hidden="true">
        <img v-if="props.doorArt" :src="libraryImageUrl(props.doorArt)" alt="" />
      </div>
      <div class="wedding-door wedding-door-right" aria-hidden="true">
        <img v-if="props.doorArt" :src="libraryImageUrl(props.doorArt)" alt="" />
      </div>
    </div>
    <a class="wedding-entrance-link" href="#wedding-salam">{{ props.text }}</a>
  </div>
</template>

<style src="./wedding-entrance.css"></style>
