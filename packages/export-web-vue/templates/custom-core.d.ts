type Feature = (context: unknown) => unknown

interface BrowserRuntime {
  (root: HTMLElement): (() => void) | undefined
  register(name: string, feature: Feature): void
}

export default function createRuntime(): BrowserRuntime
