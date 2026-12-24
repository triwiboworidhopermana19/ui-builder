import { spawnSync } from 'node:child_process'
import { existsSync } from 'node:fs'
import { mkdtemp, readFile, readdir, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join, relative, sep } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { CoverageReport } from 'monocart-coverage-reports'
import { build } from 'vite'

const projectRoot = fileURLToPath(new URL('../../', import.meta.url))
const projectUrl = pathToFileURL(projectRoot).href
const outputDir = join(projectRoot, 'coverage')
const npmPath = process.env.npm_execpath
const packageJavaScript = /^packages\/[^/]+\/dist\/.+\.js$/

function runNpm(args, env = {}) {
  const { error, status, signal } = spawnSync(process.execPath, [npmPath, ...args], {
    cwd: projectRoot,
    env: { ...process.env, ...env },
    stdio: 'inherit',
  })

  if (error) {
    throw error
  }

  if (status !== 0) {
    throw new Error(`npm ${args.join(' ')} failed (${signal ?? status}).`)
  }
}

function isProjectSource(path) {
  const isSourceDirectory = /^(?:src|packages|scripts)\//.test(path)
  const isJavaScript = /\.(?:[cm]?js|[cm]?ts|vue)$/.test(path)
  const isGeneratedOrTest =
    /(?:^|\/)(?:dist|generated|node_modules|templates|test)\/|\.test\./.test(path)

  return isSourceDirectory && isJavaScript && !isGeneratedOrTest
}

function isCoverageEntry({ url }) {
  if (url.startsWith(projectUrl)) {
    const path = url.slice(projectUrl.length)
    return isProjectSource(path) || packageJavaScript.test(path)
  }

  return url.startsWith('http:')
}

const packageSourceMaps = {
  name: 'coverage-package-source-maps',
  enforce: 'pre',
  async load(id) {
    const path = relative(projectRoot, id).split(sep).join('/')
    const mapPath = `${id}.map`

    if (packageJavaScript.test(path) && existsSync(mapPath)) {
      const code = await readFile(id, 'utf8')
      const map = JSON.parse(await readFile(mapPath, 'utf8'))
      return { code, map }
    }
  },
}

async function writeReport(nodeCoverage, browserCoverage) {
  const browserFiles = await readdir(browserCoverage)

  if (!browserFiles.length || !(await readdir(nodeCoverage)).length) {
    throw new Error('Expected coverage data from both the Node and Chromium tests.')
  }

  const report = new CoverageReport({
    name: 'UI Builder test coverage',
    baseDir: projectRoot,
    outputDir,
    reports: ['lcovonly', 'html', 'text-summary'],
    logging: 'error',
    entryFilter: isCoverageEntry,
    sourcePath: (path, { url, distFile }) => {
      if (distFile && url.startsWith('http:')) {
        return new URL(url).pathname.slice(1)
      }

      return path
    },
    sourceFilter: isProjectSource,
    outputFilter: ({ sourcePath }) => isProjectSource(sourcePath),
  })

  await report.addFromDir(nodeCoverage)

  for (const file of browserFiles) {
    const entries = JSON.parse(await readFile(join(browserCoverage, file), 'utf8'))
    await report.add(entries)
  }

  await report.generate()
  const lcov = await readFile(join(outputDir, 'lcov.info'), 'utf8')

  if (!lcov.includes('\nSF:src/') || !lcov.includes('\nSF:packages/')) {
    throw new Error('Coverage must include original editor and package sources.')
  }
}

const rawCoverage = await mkdtemp(join(tmpdir(), 'ui-builder-coverage-'))
const nodeCoverage = join(rawCoverage, 'node')
const browserCoverage = join(rawCoverage, 'chromium')

try {
  await rm(outputDir, { recursive: true, force: true })

  runNpm(['run', 'assets:publish'], { NODE_V8_COVERAGE: nodeCoverage })
  runNpm(['run', 'build:packages'])
  await build({
    root: projectRoot,
    plugins: [packageSourceMaps],
    build: { sourcemap: 'inline', minify: false },
  })
  runNpm(['run', 'test:node'], { NODE_V8_COVERAGE: nodeCoverage })
  runNpm(['run', 'test:browser', '--', '--workers=1'], {
    UI_BUILDER_BROWSER_COVERAGE_DIR: browserCoverage,
  })

  await writeReport(nodeCoverage, browserCoverage)
} finally {
  await rm(rawCoverage, { recursive: true, force: true })
}
