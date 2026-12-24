# Code quality

## Package responsibilities

| Area                         | Owns                                                             |
| ---------------------------- | ---------------------------------------------------------------- |
| `src`                        | Vue editor, session state, registry, and browser integration     |
| `packages/core`              | Basic components, builder documents, and layout operations       |
| `packages/code-ui`           | Editable code panels and shared web markup                       |
| `examples/`                  | Authored projects that demonstrate the builder                   |
| `packages/commerce`          | Catalog, checkout contracts, and storefront templates            |
| `packages/commerce-ui`       | Storefront preview, commerce UI, and themes                      |
| `packages/dashboard`         | Reporting models, component definitions, and dashboard templates |
| `packages/dashboard-ui`      | Vue dashboard, chart, and table blocks                           |
| `packages/landing-pages`     | Marketing sections and testimonials                              |
| `packages/project-preset`    | Standard project reader, compatibility, and Library composition  |
| `packages/vue-runtime`       | Shared Vue controls and page runtime                             |
| `packages/codegen`           | Validated export model, adapter contract, assets, and file paths |
| `packages/export-web-shared` | Common web markup, output encoding, and standalone runtime       |
| `packages/export-web-html`   | HTML files and classic browser scripts                           |
| `packages/export-web-vue`    | Vue pages, components, and module scripts                        |

Use workspace package exports for cross-package imports. Co-locate code by responsibility and keep document operations independent of Vue. Use a composable for stateful editor behavior with its own lifecycle. [Vue style guide](https://vuejs.org/style-guide/) · [Vue composables](https://vuejs.org/guide/reusability/composables.html)

Register new feature components through the host's extension list. Keep feature packages downstream of the platform, with their own contribution entry points and maintenance skills. [Builder extensions](extensions.md)

## Names and folders

- Use PascalCase for Vue files and component names. Registered canvas blocks use the `Block` suffix.
- Match the filename to `useFeature` when a composable is the module's main export. Use kebab-case for other modules, stylesheets, folders, and test filenames.
- Keep editor features under `src/features/editor` and place their views, state, helpers, and styles together. Keep reporting and storefront views in their feature packages and shared Vue controls in `packages/vue-runtime`.
- Group workspace source by feature. Preserve existing public package subpaths, saved component keys, routes, and generated file paths when renaming source.

## Implementation

- Keep the main flow visible through descriptive names, early returns, and blank lines between stages. Extract a helper when it names a meaningful operation or shares a rule across callers. Name a regular expression by what it recognizes.
- Check for existing code and built-in APIs first. Use Valibot for shared validation, Vue for reactive state, and the existing archive library for export ZIPs. Add a dependency when it replaces substantial generic logic and passes dependency review.
- Prepare the export data once and let each adapter choose how to emit it. Keep file scaffolds and export README content in `templates/`, preserve stable names and ordering, and exercise both generated formats when changing shared output. [OpenAPI Generator templates](https://openapi-generator.tech/docs/templating/)
- Bound and validate data when it enters the app or an adapter. Encode it for its destination context when rendering. Keep template execution limited to trusted source, and enforce authorization and order integrity on the server. [Vue security](https://vuejs.org/guide/best-practices/security.html) · [OWASP input validation](https://cheatsheetseries.owasp.org/cheatsheets/Input_Validation_Cheat_Sheet.html) · [OWASP output encoding](https://cheatsheetseries.owasp.org/cheatsheets/Cross_Site_Scripting_Prevention_Cheat_Sheet.html)
- Define catalog records and checkout validation in Commerce. Let the project preset read those records alongside the layout, and keep the preview and web exports on the same contract.

## Checks

`npm run check` runs the dependency audit, Prettier, package builds, ESLint, dependency-cruiser, tests, Vue type checking, and the production build. CI runs the same command on pull requests and pushes to `main`. Prettier owns formatting. ESLint owns correctness, Vue conventions, and SonarJS complexity checks. Dependency-cruiser enforces dependency direction and checks for runtime cycles. [Prettier and linters](https://prettier.io/docs/integrating-with-linters.html) · [Vue TypeScript linting](https://github.com/vuejs/eslint-config-typescript) · [SonarJS](https://github.com/SonarSource/SonarJS) · [Dependency-cruiser rules](https://github.com/sverweij/dependency-cruiser/blob/main/doc/rules-reference.md)

ESLint reports every function above the SonarJS cognitive complexity limit of 15. Resolve a finding by separating responsibilities. Keep any justified lint exemption scoped to the affected line and explain it there.

### Test coverage

Run `npx playwright install chromium` once, then run `npm run test:coverage`. The command runs the Node and Chromium suites and maps their coverage to the original TypeScript and Vue files. Open `coverage/index.html` to inspect the exercised code. GitHub Actions uploads the report and passes `coverage/lcov.info` to SonarQube Cloud.

### SonarQube Cloud

Import this repository into SonarQube Cloud and turn off the project's automatic analysis. Enable secretless analysis for GitHub Actions in the SonarQube Cloud organization and set the repository's `SONAR_CLOUD_ENABLED` Actions variable to `true`.

After the default-branch checks pass, the SonarQube job exchanges the job's GitHub OIDC identity for a short-lived project token. It uses the returned organization and project keys to run the scan and waits for the quality gate. [SonarQube Cloud secretless analysis](https://docs.sonarsource.com/sonarqube-cloud/analyzing-source-code/ci-based-analysis/github-actions-for-sonarcloud/secretless-github)
