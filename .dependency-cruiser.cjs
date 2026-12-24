const editorSource = '^src/'
const core = '^packages/core/'
const codegen = '^packages/codegen/'
const shared = '^packages/export-web-shared/'
const html = '^packages/export-web-html/'
const vue = '^packages/export-web-vue/'
const exampleSources = '^(?:docs|public)/examples/'
const featurePackages =
  '^packages/(code-ui|commerce(-ui)?|dashboard(-ui)?|landing-pages|project-preset)/'
const runtime = '^packages/vue-runtime/'
const privatePackageSource = '^packages/[^/]+/src/'
const vueFramework = '^node_modules/(vue|@vue)(/|$)'

function forbid(name, from, to) {
  return { name, severity: 'error', from: { path: from }, to: { path: to } }
}

function otherPackages(...allowed) {
  return `^packages/(?!(?:${allowed.join('|')})/)`
}

module.exports = {
  forbidden: [
    {
      name: 'no-runtime-import-cycles',
      severity: 'error',
      from: {},
      to: { circular: true, viaOnly: { dependencyTypesNot: ['type-only'] } },
    },
    {
      name: 'use-public-package-exports',
      severity: 'error',
      from: { path: '^packages/([^/]+)/' },
      to: { path: privatePackageSource, pathNot: '^packages/$1/' },
    },
    forbid('editor-uses-public-package-exports', editorSource, privatePackageSource),
    forbid('feature-packages-do-not-import-app-internals', featurePackages, editorSource),
    ...['commerce', 'dashboard', 'landing-pages'].map((name) =>
      forbid(
        `${name}-model-is-independent`,
        `^packages/${name}/`,
        `${otherPackages(name, 'core')}|${vueFramework}`,
      ),
    ),
    forbid(
      'project-preset-composes-feature-models',
      '^packages/project-preset/',
      `${otherPackages('project-preset', 'core', 'commerce', 'dashboard', 'landing-pages')}|${vueFramework}`,
    ),
    forbid(
      'vue-runtime-is-shared',
      runtime,
      `${editorSource}|${otherPackages('vue-runtime', 'core')}`,
    ),
    forbid(
      'core-is-framework-and-target-independent',
      core,
      `${editorSource}|${otherPackages('core')}|${vueFramework}`,
    ),
    forbid('packages-do-not-depend-on-examples', '^packages/', exampleSources),
    forbid(
      'codegen-depends-only-on-core',
      codegen,
      `${editorSource}|${otherPackages('codegen', 'core')}|${vueFramework}`,
    ),
    forbid(
      'shared-rendering-does-not-depend-on-a-target',
      shared,
      `${editorSource}|${otherPackages('export-web-shared', 'codegen', 'core', 'commerce', 'dashboard')}`,
    ),
    forbid(
      'html-adapter-is-standalone',
      html,
      `${editorSource}|${otherPackages('export-web-html', 'export-web-shared', 'codegen')}`,
    ),
    forbid(
      'vue-adapter-is-standalone',
      vue,
      `${editorSource}|${otherPackages('export-web-vue', 'export-web-shared', 'codegen')}`,
    ),
  ],
  options: {
    doNotFollow: { path: '(^|/)(node_modules|dist)(/|$)' },
    exclude: { path: '(^|/)(generated|templates)(/|$)' },
    tsPreCompilationDeps: 'specify',
    enhancedResolveOptions: {
      exportsFields: ['exports'],
      conditionNames: ['import', 'node', 'default'],
    },
  },
}
