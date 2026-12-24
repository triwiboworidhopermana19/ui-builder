import { onScopeDispose, ref, watch, type Ref } from 'vue'

export function useDebouncedSearch(
  target: Readonly<Ref<Ref<string> | undefined>>,
  delay: () => number,
) {
  const draft = ref('')

  let timer: ReturnType<typeof setTimeout> | undefined

  function cancel() {
    clearTimeout(timer)
    timer = undefined
  }

  function commit() {
    cancel()

    const query = target.value

    if (query) {
      query.value = draft.value
    }
  }

  watch(
    () => [target.value, target.value?.value] as const,
    ([, value]) => {
      cancel()
      draft.value = value ?? ''
    },
    { immediate: true, flush: 'sync' },
  )

  watch(
    draft,
    (value) => {
      cancel()

      const query = target.value

      if (!query || query.value === value) {
        return
      }

      const wait = delay()

      if (wait === 0 || !value) {
        query.value = value
      } else {
        timer = setTimeout(commit, wait)
      }
    },
    { flush: 'sync' },
  )

  onScopeDispose(cancel)

  return { draft, commit }
}
