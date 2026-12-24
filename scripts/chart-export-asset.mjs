import { readFile } from 'node:fs/promises'
import { dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
import { build } from 'vite'

const moduleId = 'virtual:chart-export'
const resolvedId = '\0' + moduleId
const entry = fileURLToPath(import.meta.resolve('@ui-builder/dashboard-ui/chart-export'))
const chartDirectory = dirname(entry)
const d3License = new URL('../node_modules/echarts/licenses/LICENSE-d3', import.meta.url)

async function bundleChartExport() {
  const [result] = await build({
    configFile: false,
    logLevel: 'error',
    define: { 'process.env.NODE_ENV': JSON.stringify('production') },
    build: {
      lib: { entry, name: 'echarts', formats: ['iife'] },
      license: true,
      minify: 'oxc',
      write: false,
    },
  })

  const chart = result.output.find((item) => item.type === 'chunk' && item.isEntry)
  const licenses = result.output.find((item) => item.type === 'asset')
  if (!chart || !licenses) throw new Error('Chart export is missing its script or licenses.')

  const d3 = await readFile(d3License, 'utf8')
  return {
    modules: chart.moduleIds.filter((id) => dirname(id) === chartDirectory),
    script: `/*! Apache ECharts custom build. See licenses/echarts-LICENSE.txt. */\n${chart.code}`,
    license: `${licenses.source}\n## d3.js (BSD-3-Clause)\n\n${d3}`,
  }
}

export function chartExportAsset() {
  let isBuild = false
  return {
    name: 'chart-export-asset',
    configResolved(config) {
      isBuild = config.command === 'build'
    },
    resolveId(id) {
      if (id === moduleId) return resolvedId
    },
    async load(id) {
      if (id !== resolvedId) return

      const { script, license, modules } = await bundleChartExport()
      for (const module of modules) this.addWatchFile(module)

      if (!isBuild) return `export default ${JSON.stringify({ script, license })}`

      const asset = this.emitFile({ type: 'asset', name: 'echarts-export.js', source: script })
      return `export default { url: import.meta.ROLLUP_FILE_URL_${asset}, license: ${JSON.stringify(license)} }`
    },
  }
}
