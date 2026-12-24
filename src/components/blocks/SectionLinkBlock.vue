<script setup lang="ts">
import { inject } from 'vue'
import type { BlockProps } from '@ui-builder/project-preset/componentDefinitions'
import { scrollToSection } from '@ui-builder/vue-runtime/page-runtime'
import { storefrontKey } from '@ui-builder/commerce-ui/storefront'

const props = withDefaults(
  defineProps<{
    text: string
    sectionTarget?: string
    targetCategory?: string
    buttonStyle?: BlockProps['buttonStyle']
  }>(),
  { buttonStyle: 'primary' },
)

const storefront = inject(storefrontKey)

const variants = {
  primary: 'border-[#244537] bg-[#244537] text-white enabled:hover:bg-[#345e4b]',
  secondary: 'border-edge bg-white text-ink enabled:hover:bg-control-hover',
  outline: 'border-[#244537] bg-transparent text-[#244537] enabled:hover:bg-control-hover',
}

function navigate(event: MouseEvent) {
  if (!props.sectionTarget) {
    return
  }

  scrollToSection(event.currentTarget as HTMLElement, props.sectionTarget.trim(), (target) => {
    if (storefront && target.querySelector('[data-storefront-catalog]')) {
      storefront.query.value = ''
      storefront.category.value = props.targetCategory?.trim() ?? ''
    }
  })
}
</script>

<template>
  <button
    type="button"
    data-section-link
    class="min-h-10 cursor-pointer rounded-md border px-3.5 text-sm font-semibold focus-visible:outline-2"
    :class="
      variants[buttonStyle === 'outline' || buttonStyle === 'secondary' ? buttonStyle : 'primary']
    "
    :disabled="!storefront?.preview.value || !sectionTarget"
    @click="navigate"
  >
    {{ text }}
  </button>
</template>
