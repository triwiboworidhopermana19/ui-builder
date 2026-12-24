# @ui-builder/core

The editor-independent project model for UI Builder. It defines basic components, project and layer validation, layout operations, and reusable components.

## Usage

```ts
import { createProject, parseProjectJson, serializeProject } from '@ui-builder/core'

const project = createProject({ version: 1, nodes: [] })
const restored = parseProjectJson(serializeProject(project))
```

Use the main entry point for project and layout operations. Hosts can install additional components through the extension registry. The standard editor's project preset supplies its shipped feature packages.

## Development

Use Node 24. From this directory, run `npm run build` to generate JavaScript and TypeScript declarations in `dist`. Run `npm pack` to package the module, or `npm run check` from the workspace root to validate the app and packages together.

See the [maintenance guide](AGENTS.md) for saved-document compatibility checks.
