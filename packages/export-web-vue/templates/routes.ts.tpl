import type { Component } from 'vue'
{{productDataImport}}{{pageImports}}

type PageRoute = { component: Component; title: string; props?: Record<string, unknown> }

export const pages = new Map<string, PageRoute>([
{{routeEntries}}
])

export const home = {{homeSlug}}

export const fallbackPage: PageRoute = { component: {{homeComponent}}, title: {{homeTitle}} }
