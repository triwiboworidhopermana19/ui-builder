import { renderTemplate, type ExportModel, type ExportPage } from '@ui-builder/codegen'
import { htmlPageEntry } from '@ui-builder/export-web-html/manifest'
import { escapeText } from '@ui-builder/export-web-shared'
import { viewportDevices, type ViewportDevice } from '../canvas/viewport-devices'
import type { EditorExportAdapter } from './export-adapters'
import verifyTemplate from './templates/verify.html?raw'
import readmeTemplate from './templates/verify-readme.md?raw'

type VerificationFormat = 'html' | 'vue'
export type ExportVerificationContext = { pageId: string; device: ViewportDevice }

const verification = {
  html: {
    label: 'HTML',
    path: 'verify.html',
    instructions: 'Open `verify.html` from the extracted folder.',
  },
  vue: {
    label: 'Vue',
    path: 'public/verify.html',
    instructions: 'Start the exported Vue app and open `/verify.html` in your browser.',
  },
} as const

export function verificationInstructions(format: string, files: Record<string, unknown>) {
  if (format !== 'html' && format !== 'vue') {
    return
  }

  const entry = verification[format]

  return Object.hasOwn(files, entry.path) ? entry.instructions.replaceAll('`', '') : undefined
}

function pageEntry(page: ExportPage, format: VerificationFormat) {
  return format === 'vue' ? `index.html#/${page.slug}` : htmlPageEntry(page)
}

function renderVerification(
  model: ExportModel,
  format: VerificationFormat,
  context: ExportVerificationContext,
) {
  const page = model.pages.find(({ id }) => id === context.pageId) ?? model.home
  const selected = (matches: boolean) => (matches ? ' selected' : '')

  const pages = model.pages.map((item) => {
    const entry = escapeText(pageEntry(item, format))

    return `<option value="${entry}"${selected(item === page)}>${escapeText(item.title)}</option>`
  })

  const devices = viewportDevices.map(({ label, width, height }) => {
    return `<option value="${label}" data-width="${width}" data-height="${height}"${selected(label === context.device.label)}>${label}</option>`
  })

  return renderTemplate(verifyTemplate, {
    format: verification[format].label,
    pages: pages.join('\n'),
    devices: devices.join('\n'),
    entry: escapeText(pageEntry(page, format)),
    width: String(context.device.width),
    height: String(context.device.height),
  })
}

export function withExportVerification(
  adapter: EditorExportAdapter,
  context: ExportVerificationContext,
) {
  const format = adapter.verificationFormat

  if (!format) {
    return adapter
  }

  return {
    ...adapter,
    async generate(input) {
      const output = await adapter.generate(input)
      const { path, instructions } = verification[format]
      const files = { ...output.files, [path]: renderVerification(input.model, format, context) }
      const readme = files['README.md']
      if (typeof readme === 'string') {
        files['README.md'] =
          readme.trimEnd() +
          '\n\n' +
          renderTemplate(readmeTemplate, { open: instructions }).trimStart()
      }

      return { ...output, files }
    },
  } satisfies EditorExportAdapter
}
