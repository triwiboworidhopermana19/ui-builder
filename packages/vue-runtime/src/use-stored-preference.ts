import { onMounted, ref, watch } from 'vue'

export function useStoredPreference(key: string, previousKey?: string) {
  const preference = ref('')

  onMounted(() => {
    try {
      const storage = window.localStorage
      const previous = previousKey ? storage.getItem(previousKey) : null

      preference.value = storage.getItem(key) ?? previous ?? ''
    } catch {
      // The preference still works in memory when storage is unavailable.
      return
    }

    watch(
      preference,
      (value) => {
        try {
          window.localStorage.setItem(key, value)
        } catch {
          // Keep the current preference when it cannot be saved.
        }
      },
      { flush: 'sync' },
    )
  })

  return preference
}
