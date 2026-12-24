#!/usr/bin/env node
import { mkdir, readdir, readFile, writeFile } from 'node:fs/promises'
import { basename, join } from 'node:path'

const templateDirectory = 'templates'
const outputDirectory = 'src/generated'

const defaultTemplates = await readdir(templateDirectory)
const templatePaths = defaultTemplates.map((name) => join(templateDirectory, name))
templatePaths.push(...process.argv.slice(2))
const templateFilenames = templatePaths.map((path) => basename(path)).sort()

if (new Set(templateFilenames).size !== templateFilenames.length) {
  throw new Error('Template names must be unique.')
}

const entries = await Promise.all(
  templatePaths.map(async (path) => [basename(path), await readFile(path, 'utf8')]),
)

const templateNameType = templateFilenames.map((name) => JSON.stringify(name)).join(' | ')
const bundledTemplates = JSON.stringify(Object.fromEntries(entries), null, 2)
const moduleSource = [
  '// Generated from the template sources. Edit the source files.',
  `type TemplateName = ${templateNameType}`,
  '',
  `export const templates: Readonly<Record<TemplateName, string>> = ${bundledTemplates}`,
  '',
].join('\n')

await mkdir(outputDirectory, { recursive: true })
await writeFile(join(outputDirectory, 'templates.ts'), moduleSource)
