import { readFile, writeFile } from 'node:fs/promises'
import { runtimeFeatures } from '@ui-builder/export-web-shared'
import { classicRuntime } from '../dist/runtime.js'

const features = runtimeFeatures

const sources = Object.fromEntries(
  await Promise.all(
    ['core', ...features].map(async (name) => [
      name,
      await readFile(
        new URL(import.meta.resolve(`@ui-builder/export-web-shared/assets/runtime/${name}.js`)),
        'utf8',
      ),
    ]),
  ),
)

const { 'core.js': core, 'boot.js': boot, ...scripts } = classicRuntime(sources, features)

await writeFile(
  new URL('../dist/interactions.js', import.meta.url),
  [core, ...Object.values(scripts), boot].join('\n'),
)
