import { inject, provide, type Component, type InjectionKey } from 'vue'

interface CommerceRenderers {
  Button: Component
  Image: Component
  Layers: Component
  Viewport: Component
}

const rendererKey: InjectionKey<CommerceRenderers> = Symbol('commerce renderers')

export function provideCommerceRenderers(renderers: CommerceRenderers) {
  provide(rendererKey, renderers)
}

export function useCommerceRenderers() {
  const renderers = inject(rendererKey)
  if (!renderers) throw new Error('Provide UI Builder renderers before mounting the commerce UI.')
  return renderers
}
