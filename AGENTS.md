# UI Builder

This Vue 3 and Vite project builds a visual editor for composing pages from registered Vue components. The [React reference](https://github.com/olliethedev/ui-builder) supplies feature context. Use its registry, JSON layout, and rendering concepts with Vue components and an original interface.

## Working in the repository

- Use Node 24 and npm 11. Keep package-lock.json with manifest changes.
- Use Vue single-file components with `<script setup lang="ts">` and the `src/` directory.
- Load [vue-builder](.agents/skills/vue-builder/SKILL.md) for work on editor state, layout documents, the component registry, or rendering.
- Load [dependency-review](.agents/skills/dependency-review/SKILL.md) when adding or upgrading dependencies or reviewing advisories.
- Load [code-quality](.agents/skills/code-quality/SKILL.md) for refactors, new packages, exporter or validation changes, and quality tooling. Follow the coding standards below.
- When changing a workspace package, read its `AGENTS.md` and the maintenance skill it links to. Give new packages both files and keep the skill under the package’s `.agents/skills/` directory so it travels with a repository split.
- Use [builder-extensions](.agents/skills/builder-extensions/SKILL.md) when contributing a new component or feature package through the extension registry.
- After changing a template, ask an independent GPT‑6.2 Sol agent with medium reasoning to review the rendered result. Request a 1–10 rating, specific professional feedback on design and usability, and an explicit approval decision. Address requested changes and send the revised template back to the reviewer until they approve it. Report the actual verdict and any verification limits when handing off the work.
- Keep internal implementation plans out of `docs/`.
- Run `npm run check` before handing off changes. Keep development bound to loopback.
- After verification, remove generated `dist/` directories and workspace `.data/`. Move local databases, exported projects, and configuration to Trash before clearing them so they can be recovered.
- Use the installed graphify skill when the user invokes `/graphify`. If a graph already exists, consult it for codebase questions.

## Coding standards

- Import platform APIs through public workspace package exports. Keep schemas and document operations in the owning model package. Keep Vue views and reactive editor state in the UI packages or editor.
- Use PascalCase for Vue components. Use the `Block` suffix for registered canvas blocks, `useFeature` for composables, and kebab-case for other modules, styles, and test files.
- Group workspace code by feature. Preserve saved component keys, public subpaths, routes, and generated file paths when reorganizing source.
- Prefer readable control flow with early returns, braces, and blank lines between operations. Name regular expressions by what they match. Keep SonarJS cognitive complexity within the configured limit and explain any line-level lint exemption.
- Keep package tests with their package, editor unit tests with their owning feature, and cross-package and browser suites under `test/`.
