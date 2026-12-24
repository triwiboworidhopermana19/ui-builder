---
name: code-quality
description: Apply UI Builder's coding standard when refactoring source, adding packages, changing exporters or validation boundaries, or maintaining the quality checks.
---

# UI Builder code quality

Read the [repository coding standards](../../../AGENTS.md#coding-standards) before editing. Identify the package that owns the change and follow its public exports and existing callers before adding a new abstraction.

- Keep editor session state in the editor and Vue components in the package that owns them. Keep reusable document operations and project schemas in Core. Keep Codegen's model and adapter contract format-agnostic.
- Keep authored example projects under `public/examples/` and live documentation samples under `docs/examples/`. Workspace packages use their own test fixtures and public package APIs. Dependency Cruiser enforces the boundary around the documentation examples.
- Look for an existing schema, Vue API, browser or Node API, or maintained library before adding a parser, sanitizer, serializer, or archive helper. Use the [dependency-review skill](../dependency-review/SKILL.md) for a new dependency.
- Refactor by responsibility. Name predicates and regular expressions by the inputs they accept or reject. Write one operation per statement and use blank lines between changes of responsibility. Keep export scaffolds and README content in template files.
- Treat imported documents, adapter results, URL or DOM data, and API payloads as untrusted. Validate at the boundary and escape for the target context when rendering. Preserve saved document formats and generated behavior during a readability change.
- Run `npm run format` for the formatting baseline or `npx prettier --write <files>` for scoped edits, then `npm run check`. Keep justified lint exemptions scoped to the affected line and explain the reason there.
- Use the existing coverage workflow for changes to quality tooling. GitHub Actions uploads the coverage artifact and imports `coverage/lcov.info` in the SonarQube job. The default-branch scan uses GitHub OIDC and the `SONAR_CLOUD_ENABLED` repository variable. The SonarQube project uses CI analysis.
- For export changes, run the adapter regressions and verify generated output through the normal entry point. Changes to source templates require rebuilding the packages.
