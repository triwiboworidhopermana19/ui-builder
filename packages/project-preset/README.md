# @ui-builder/project-preset

Reads and writes projects created by the standard UI Builder editor. It composes Core with the shipped Commerce, Dashboard, and Landing Pages definitions, handles older saved projects, and assembles the editor’s Library.

Import `parseProjectJson`, `serializeProject`, or `copyProjectPage` from `@ui-builder/project-preset` to work with saved Builder projects. The `@ui-builder/project-preset/library` entry exposes the assembled Library. Use `@ui-builder/core` when a host supplies its own component registry and project profile.

From the monorepo root, build the workspace packages and run `npm test -w @ui-builder/project-preset`. See the [maintenance guide](AGENTS.md) for saved-project compatibility checks.
