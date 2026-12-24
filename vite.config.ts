import tailwindcss from '@tailwindcss/vite'
import vue from '@vitejs/plugin-vue'
import { defineConfig } from 'vite'
import { chartExportAsset } from './scripts/chart-export-asset.mjs'

export default defineConfig({
  plugins: [vue(), tailwindcss(), chartExportAsset()],
  server: { host: '127.0.0.1' },
  preview: { host: '127.0.0.1' },
})
