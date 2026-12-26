import { createHash } from 'node:crypto'
import { fileURLToPath } from 'node:url'
import vue from '@vitejs/plugin-vue'
import { build } from 'vite'

const exampleAnchor = /\bdata-anchor="example-[a-z0-9-]+"/
const articleAnchor = /\bdata-anchor="docs-article"/

export async function addDocumentationPlaygrounds(files) {
  const pages = Object.entries(files).filter(
    ([path, html]) =>
      path.endsWith('.html') &&
      typeof html === 'string' &&
      (exampleAnchor.test(html) || articleAnchor.test(html)),
  )

  if (!pages.length) {
    throw new Error('The technical documentation has no articles or live examples.')
  }

  const entry = fileURLToPath(new URL('../docs/site/playground.ts', import.meta.url))
  const bundle = await build({
    configFile: false,
    logLevel: 'error',
    define: { 'process.env.NODE_ENV': JSON.stringify('production') },
    plugins: [vue()],
    build: {
      license: true,
      write: false,
      lib: {
        entry,
        name: 'UIBuilderDocumentation',
        formats: ['iife'],
        fileName: () => 'playground.js',
        cssFileName: 'playground',
      },
    },
  })

  for (const { output } of Array.isArray(bundle) ? bundle : [bundle]) {
    for (const file of output) {
      files[`assets/${file.fileName}`] = file.type === 'chunk' ? file.code : file.source
    }
  }

  const scriptVersion = createHash('sha256')
    .update(files['assets/playground.js'])
    .digest('hex')
    .slice(0, 12)
  const assets = [
    '  <link rel="stylesheet" href="./assets/playground.css">',
    `  <script defer src="./assets/playground.js?v=${scriptVersion}"></script>`,
  ]

  for (const [path, html] of pages) {
    files[path] = html.replace('</head>', [...assets, '</head>'].join('\n'))
  }
}
