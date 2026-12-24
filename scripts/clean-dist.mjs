import { readdirSync, rmSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = fileURLToPath(new URL('..', import.meta.url))
const packages = join(root, 'packages')
const workspaceDirs = readdirSync(packages, { withFileTypes: true })
  .filter((entry) => entry.isDirectory())
  .map(({ name }) => join(packages, name))

for (const directory of [root, ...workspaceDirs]) {
  rmSync(join(directory, 'dist'), { recursive: true, force: true })
}
