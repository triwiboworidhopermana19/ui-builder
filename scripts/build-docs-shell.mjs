import { fileURLToPath } from 'node:url'
import { build } from 'vite'

const generatedProse = /<(p|h[1-6]|li)( [^<>]*)?>([^<]*)<\/\1>/g
const inlineCode = /`([^`\r\n]+)`/g

export function renderDocumentationCode(html) {
  // The HTML exporter already escapes prose, so snippets can be wrapped as text.
  return html.replace(generatedProse, (_element, tag, attributes, text) => {
    const contents = text.replace(inlineCode, '<code class="docs-inline-code">$1</code>')

    return `<${tag}${attributes ?? ''}>${contents}</${tag}>`
  })
}

export async function buildDocumentationShell() {
  const entry = fileURLToPath(new URL('../docs/site/documentation-entry.ts', import.meta.url))
  const bundle = await build({
    configFile: false,
    logLevel: 'error',
    build: {
      write: false,
      lib: { entry, name: 'UIBuilderDocumentationShell', formats: ['iife'] },
    },
  })

  const [result] = Array.isArray(bundle) ? bundle : [bundle]
  const script = result.output.find(({ type }) => type === 'chunk')

  if (!script) {
    throw new Error('The documentation shell could not be built.')
  }

  return script.code
}
