import js from '@eslint/js'
import { vueTsConfigs, withVueTs } from '@vue/eslint-config-typescript'
import prettier from 'eslint-config-prettier/flat'
import sonar from 'eslint-plugin-sonarjs'
import vue from 'eslint-plugin-vue'
import { defineConfig, globalIgnores } from 'eslint/config'
import globals from 'globals'

const vueSource = [
  'src/**/*.vue',
  'docs/{site,examples}/**/*.vue',
  'packages/code-ui/**/*.vue',
  'packages/{commerce-ui,dashboard-ui,vue-runtime}/src/**/*.vue',
]
const browserSource = [
  'src/**/*.{ts,vue}',
  'docs/{site,examples}/**/*.{ts,vue}',
  'packages/code-ui/**/*.{ts,vue}',
  'packages/{commerce-ui,dashboard-ui,vue-runtime}/**/*.{ts,vue}',
  'packages/export-web-shared/assets/runtime/**/*.ts',
]
const typedFiles = [...browserSource, 'packages/*/src/**/*.ts', 'vite.config.ts']

const vueConfig = await withVueTs(
  { rootDir: import.meta.dirname },
  globalIgnores([
    '**/dist/',
    '**/coverage/',
    '**/src/generated/',
    'public/library/*/',
    '.data/',
    '**/.nuxt/',
    '**/.output/',
    '.scannerwork/',
    'packages/*/templates/',
  ]),
  {
    name: 'correctness-and-maintainability',
    files: ['**/*.{js,mjs,cjs,ts,vue}'],
    extends: [js.configs.recommended],
    plugins: { sonarjs: sonar },
    linterOptions: { reportUnusedDisableDirectives: 'error', reportUnusedInlineConfigs: 'error' },
    rules: {
      eqeqeq: ['error', 'always', { null: 'ignore' }],
      'max-depth': ['error', 4],
      'no-eval': 'error',
      'no-implied-eval': 'error',
      'no-new-func': 'error',
      'no-return-assign': ['error', 'except-parens'],
      'no-script-url': 'error',
      'no-var': 'error',
      'prefer-const': 'error',
      'sonarjs/cognitive-complexity': ['error', 15],
      'sonarjs/no-collapsible-if': 'error',
      'sonarjs/no-duplicated-branches': 'error',
      'sonarjs/no-hardcoded-secrets': 'error',
      'sonarjs/no-identical-expressions': 'error',
      'sonarjs/no-identical-functions': 'error',
      'sonarjs/no-unsafe-unzip': 'error',
      'sonarjs/no-weak-cipher': 'error',
    },
  },
  {
    name: 'node-scripts',
    files: ['**/*.{cjs,mjs}', 'vite.config.ts'],
    languageOptions: { globals: globals.node },
  },
  {
    name: 'browser-globals',
    files: [...browserSource, ...vueSource, 'packages/export-web-shared/assets/**/*.js'],
    languageOptions: { globals: globals.browser },
  },
  {
    name: 'typed-source',
    files: typedFiles,
    extends: [vueTsConfigs.recommendedTypeChecked],
    rules: { '@typescript-eslint/consistent-type-imports': 'error' },
  },
  {
    name: 'vue-single-file-components',
    files: vueSource,
    extends: [vue.configs['flat/recommended-error']],
    rules: {
      'vue/no-v-html': 'error',
      // Block definitions own their defaults. An omitted optional prop can be meaningful.
      'vue/require-default-prop': 'off',
    },
  },
  {
    name: 'standalone-checkout-runtime',
    files: ['packages/export-web-shared/assets/checkout.js'],
    rules: { 'no-unused-vars': ['error', { varsIgnorePattern: '^checkoutRuntime$' }] },
  },
)

export default defineConfig(
  vueConfig,
  {
    name: 'strict-package-type-boundaries',
    files: ['packages/*/src/**/*.ts'],
    ignores: browserSource,
    // Framework-neutral packages use the strict TypeScript boundary rules.
    rules: {
      '@typescript-eslint/no-unsafe-argument': 'error',
      '@typescript-eslint/no-unsafe-assignment': 'error',
      '@typescript-eslint/no-unsafe-call': 'error',
      '@typescript-eslint/no-unsafe-member-access': 'error',
      '@typescript-eslint/no-unsafe-return': 'error',
    },
  },
  prettier,
)
