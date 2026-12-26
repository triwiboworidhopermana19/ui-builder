# UI Builder

A visual editor for building responsive pages and exporting them as HTML or Vue. Built with Vue 3 and Vite, inspired by [olliethedev/ui-builder](https://github.com/olliethedev/ui-builder).

## Public preview

Try editing a sample page, reusing a section, or exporting a small site. Save a copy of any project you want to keep between preview releases. See [Releases](https://github.com/triwiboworidhopermana19/ui-builder/releases) for the latest preview.

## Run the Builder

Use Node.js 24.15 or later in the 24.x series and npm 11.x.

```sh
npm ci --ignore-scripts
npm run dev
```

Open [the local editor](http://127.0.0.1:5173). Run `npm run check` to validate the project.

## Documentation

The technical documentation covers editing pages, building components, and exporting sites. It includes interactive examples you can open in the Builder.

If a step is unclear or an export behaves differently from the preview, [share feedback](https://github.com/triwiboworidhopermana19/ui-builder/issues/new?template=preview-feedback.md). Include the example or chapter you used and what you expected to happen.

### Preview the docs locally

To prepare a local copy, install the dependencies as shown above and run these commands from the repository root. Use an empty extraction folder for each new build.

```sh
npm run build:technical-docs
unzip .data/publish/technical-docs.zip -d .data/publish/technical-docs
python3 -m http.server 8080 --bind 127.0.0.1 --directory .data/publish/technical-docs
```

Open [the local documentation](http://127.0.0.1:8080) while the Python server is running. Press `Ctrl+C` in that terminal to stop the server.

### Maintainer workflow

Import the [technical guide project](public/examples/ui-builder-guide.json) into the Builder to edit a chapter. Save the updated project JSON back to the same file. The [documentation build](scripts/build-documentation.mjs) adds the examples and embedded editor from [`docs/site/`](docs/site/). Check the updated chapter on desktop and mobile in the local preview.

To add a live example, give its container a section anchor beginning with `example-`. Register a project under that key in [`playground-examples.ts`](docs/site/playground-examples.ts) and add its guide steps in [`playground-walkthroughs.ts`](docs/site/playground-walkthroughs.ts). If the example uses a custom component, register the extension in the [documentation editor host](docs/site/editor/host-extensions.ts). Preview the chapter and check that **Source** shows the original example and **Try in Builder** opens the guide.

The [showcase project](public/examples/ui-builder-showcase.json) builds separately with `npm run build:showcase`. It writes `.data/publish/showcase.zip` for the showcase site.

## Packages

| Area                 | Packages                                                                                                                                                                                             |
| -------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Project model        | [Core](packages/core/README.md), [Project Preset](packages/project-preset/README.md)                                                                                                                 |
| Storefronts          | [Commerce](packages/commerce/README.md), [Commerce UI](packages/commerce-ui/README.md)                                                                                                               |
| Dashboards           | [Dashboard](packages/dashboard/README.md), [Dashboard UI](packages/dashboard-ui/README.md)                                                                                                           |
| Blocks and Vue tools | [Landing Pages](packages/landing-pages/README.md), [Code UI](packages/code-ui/README.md), [Vue Runtime](packages/vue-runtime/README.md)                                                              |
| Export               | [Codegen](packages/codegen/README.md), [Shared Web Export](packages/export-web-shared/README.md), [HTML Export](packages/export-web-html/README.md), [Vue Export](packages/export-web-vue/README.md) |
