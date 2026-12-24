# UI Builder

This Vue 3 and Vite project builds a visual editor for composing pages from registered Vue components. The [React reference](https://github.com/olliethedev/ui-builder) supplies feature context. Use its registry, JSON layout, and rendering concepts with Vue components and an original interface.

## Working in the repository

- Use Node 24 and npm 11. Keep package-lock.json with manifest changes.
- Use Vue single-file components with `<script setup lang="ts">` and the `src/` directory.
- Load [vue-builder](.agents/skills/vue-builder/SKILL.md) for work on editor state, layout documents, the component registry, or rendering.
- Load [dependency-review](.agents/skills/dependency-review/SKILL.md) when adding or upgrading dependencies or reviewing advisories.
- Load [code-quality](.agents/skills/code-quality/SKILL.md) for refactors, new packages, exporter or validation changes, and quality tooling. Follow the [coding standard](docs/code-quality.md).
- When changing a workspace package, read its `AGENTS.md` and the maintenance skill it links to. Give new packages both files and keep the skill under the package’s `.agents/skills/` directory so it travels with a repository split.
- Use [builder-extensions](.agents/skills/builder-extensions/SKILL.md) when contributing a new component or feature package through the extension registry.
- Run `npm run check` before handing off changes. Keep development bound to loopback.
- After verification, remove generated `dist/` directories and workspace `.data/`. Move local databases, exported projects, and configuration to Trash before clearing them so they can be recovered.
- Use the installed graphify skill when the user invokes `/graphify`. If a graph already exists, consult it for codebase questions.

@/Users/pace/.codex/RTK.md
