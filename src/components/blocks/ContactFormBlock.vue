<script setup lang="ts">
import { computed, inject, ref, useTemplateRef } from 'vue'
import { contactFormCopy } from '@ui-builder/project-preset/componentDefinitions'
import { pageRuntimeKey } from '@ui-builder/vue-runtime/page-runtime'

const props = defineProps<{
  text: string
  description?: string
  contactLanguage?: keyof typeof contactFormCopy
}>()

const runtime = inject(pageRuntimeKey)

const copy = computed(() => contactFormCopy[props.contactLanguage ?? 'en'])
const title = computed(() => props.text || copy.value.title)

const form = useTemplateRef('form')
const submitted = ref(false)

function submit() {
  if (!runtime?.preview.value || !form.value?.reportValidity()) {
    return
  }

  form.value.reset()
  submitted.value = true
}

function submitOnEnter(event: KeyboardEvent) {
  // The preview iframe blocks native form submission.
  if ((event.target as HTMLElement | null)?.tagName !== 'INPUT' || event.isComposing) {
    return
  }

  event.preventDefault()
  submit()
}
</script>

<template>
  <form
    ref="form"
    class="contact-form"
    :aria-label="title"
    @submit.prevent="submit"
    @keydown.enter="submitOnEnter"
    @input="submitted = false"
  >
    <h2>{{ title }}</h2>
    <p v-if="description" class="contact-form-intro">{{ description }}</p>
    <p class="contact-form-note">{{ copy.note }}</p>
    <fieldset :disabled="!runtime?.preview.value">
      <label>
        {{ copy.name }}
        <input type="text" name="name" autocomplete="name" maxlength="120" required />
      </label>
      <label>
        {{ copy.email }}
        <input type="email" name="email" autocomplete="email" maxlength="254" required />
      </label>
      <label class="contact-form-message">
        {{ copy.message }}
        <textarea name="message" rows="4" maxlength="2000" required></textarea>
      </label>
      <button type="submit" @click.prevent="submit">{{ copy.submit }}</button>
    </fieldset>
    <p class="contact-form-status" role="status">{{ submitted ? copy.confirmation : '' }}</p>
  </form>
</template>
