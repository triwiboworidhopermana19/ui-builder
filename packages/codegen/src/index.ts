import type { BuilderProject } from '@ui-builder/core'
import * as v from 'valibot'
import { validateArchivePaths } from './archive-paths.ts'
import {
  addNotice,
  prepareExportModel,
  type ExportFiles,
  type ExportModel,
  type ExportNotice,
  type ExportOptions,
} from './model/document.ts'
import { exportAdapterSchema, exportOutputSchema } from './validation.ts'

export { relativeFile } from './archive-paths.ts'
export * from './model/document.ts'
export { renderTemplate } from './template.ts'

export const exportAdapterApiVersion = 1

const lowercaseAdapterIdPattern = /^[a-z][a-z0-9-]*$/
const projectJsonFormatId = 'json'

export interface ExportAdapterManifest {
  id: string
  label: string
  detail: string
  apiVersion: typeof exportAdapterApiVersion
}

export interface ExportInput {
  model: ExportModel
  assets: Readonly<ExportFiles>
  notices: readonly ExportNotice[]
}

export interface ExportOutput {
  files: ExportFiles
  notices?: readonly ExportNotice[]
}

export interface ExportAdapter extends ExportAdapterManifest {
  generate(input: ExportInput): ExportOutput | Promise<ExportOutput>
}

function validateAdapter(adapter: unknown): asserts adapter is ExportAdapter {
  const result = v.safeParse(exportAdapterSchema, adapter)

  if (!result.success) {
    throw new Error('Invalid export adapter manifest.')
  }

  const { id, apiVersion } = result.output

  if (id === projectJsonFormatId || !lowercaseAdapterIdPattern.test(id)) {
    throw new Error('Invalid export adapter manifest.')
  }

  if (apiVersion !== exportAdapterApiVersion) {
    throw new Error(`Unsupported export adapter API version for ${id}.`)
  }
}

function validateAdapterOutput(output: unknown): asserts output is ExportOutput {
  if (!v.safeParse(exportOutputSchema, output).success) {
    throw new Error('Invalid export adapter output.')
  }
}

export function registerExportAdapters<Adapter extends ExportAdapter>(
  adapters: readonly Adapter[],
): ReadonlyMap<string, Adapter> {
  const registry = new Map<string, Adapter>()

  for (const adapter of adapters) {
    validateAdapter(adapter)

    if (registry.has(adapter.id)) {
      throw new Error(`Duplicate export adapter ID: ${adapter.id}`)
    }

    registry.set(adapter.id, adapter)
  }
  return registry
}

export async function exportProject(
  project: BuilderProject,
  adapter: ExportAdapter,
  options: ExportOptions = {},
) {
  validateAdapter(adapter)

  const input = await prepareExportModel(project, options)
  const result: unknown = await adapter.generate(input)

  validateAdapterOutput(result)
  validateArchivePaths(Object.keys(result.files))

  const notices = [...input.notices]

  for (const { page, layer, message } of result.notices ?? []) {
    addNotice(notices, page, layer, message)
  }

  return { files: result.files, notices }
}
