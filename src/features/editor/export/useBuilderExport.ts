import { strToU8, zip } from 'fflate'
import { computed, ref, shallowRef, watch, type Ref } from 'vue'
import {
  exportProject,
  registerExportAdapters,
  type ExportFiles,
  type ExportNotice,
} from '@ui-builder/codegen'
import { serializeProject, type BuilderProject } from '@ui-builder/project-preset'
import {
  browserExportAdapters,
  browserExportOptions,
  type EditorExportAdapter,
} from './export-adapters'
import type { ExportVerificationContext } from './export-verification'

type ExportBundle = {
  files: ExportFiles
  notices: ExportNotice[]
  format: string
  label: string
  verification?: string
}

function downloadBlob(blob: Blob, name: string) {
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = name
  document.body.append(link)
  link.click()
  link.remove()
  window.setTimeout(() => URL.revokeObjectURL(url), 1000)
}

export function downloadProject(project: BuilderProject) {
  const json = serializeProject(project, 2) + '\n'
  downloadBlob(new Blob([json], { type: 'application/json' }), 'canvas.json')
}

async function createZip(files: ExportFiles) {
  const archive = Object.fromEntries(
    Object.entries(files).map(([path, value]) => [
      path,
      typeof value === 'string' ? strToU8(value) : value,
    ]),
  )

  return new Promise<Uint8Array>((resolve, reject) =>
    zip(archive, (error, data) => {
      if (error) {
        reject(error)
      } else {
        resolve(data)
      }
    }),
  )
}

export function useBuilderExport(
  project: Readonly<Ref<BuilderProject>>,
  suppliedAdapters: Readonly<Ref<readonly EditorExportAdapter[] | undefined>>,
) {
  const adapters = computed(() =>
    registerExportAdapters(
      (suppliedAdapters.value ?? browserExportAdapters).filter(
        ({ id }) => id === 'html' || id === 'vue',
      ),
    ),
  )

  const target = ref(adapters.value.keys().next().value ?? 'html')
  const selectedAdapter = computed(() => adapters.value.get(target.value))
  const preparing = ref(false)
  const feedback = ref('')
  const bundle = shallowRef<ExportBundle>()
  const formats = computed(() => [...adapters.value.values()])
  let operation = 0

  function invalidate() {
    operation += 1
    preparing.value = false
    feedback.value = ''
    bundle.value = undefined
  }

  watch([project, adapters, target], invalidate, {
    flush: 'sync',
  })

  async function prepare(verification: ExportVerificationContext) {
    if (preparing.value) {
      return
    }

    const adapter = selectedAdapter.value

    if (!adapter) {
      return
    }

    const currentOperation = ++operation
    preparing.value = true
    feedback.value = ''

    try {
      const { withExportVerification, verificationInstructions } =
        await import('./export-verification')

      const result = await exportProject(
        project.value,
        withExportVerification(adapter, verification),
        browserExportOptions,
      )
      if (currentOperation === operation) {
        bundle.value = {
          ...result,
          format: adapter.id,
          label: adapter.label,
          verification: verificationInstructions(adapter.id, result.files),
        }
      }
    } catch (error) {
      if (currentOperation !== operation) {
        return
      }

      feedback.value =
        error instanceof Error ? error.message : 'The export could not be prepared. Try again.'
    } finally {
      if (currentOperation === operation) {
        preparing.value = false
      }
    }
  }

  async function downloadBundle() {
    const currentBundle = bundle.value

    if (!currentBundle || preparing.value) {
      return
    }

    const currentOperation = ++operation
    preparing.value = true
    feedback.value = ''

    try {
      const bytes = await createZip(currentBundle.files)

      if (currentOperation !== operation) {
        return
      }

      downloadBlob(
        new Blob([new Uint8Array(bytes).buffer], { type: 'application/zip' }),
        `ui-builder-${currentBundle.format}.zip`,
      )

      return true
    } catch {
      if (currentOperation === operation) {
        feedback.value = 'The ZIP download could not be created. Try again.'
      }

      return false
    } finally {
      if (currentOperation === operation) {
        preparing.value = false
      }
    }
  }

  return {
    bundle,
    downloadBundle,
    feedback,
    formats,
    preparing,
    prepare,
    reset: invalidate,
    target,
  }
}
