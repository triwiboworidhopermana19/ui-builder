# UI Builder

A visual editor for building responsive pages and exporting them as HTML or Vue. Built with Vue 3 and Vite, inspired by [olliethedev/ui-builder](https://github.com/olliethedev/ui-builder).

## Run the Builder

Use Node 24 and npm 11.

```sh
npm ci --ignore-scripts
npm run dev
```

Open [the local editor](http://127.0.0.1:5173). Run `npm run check` to validate the project.

## Documentation

The technical documentation covers editing pages, building components, and exporting sites. Its source is the [technical guide project](public/examples/ui-builder-guide.json). Import that file into the Builder to edit a chapter. The build adds the live examples and their editor from [`docs/site/`](docs/site/).

Until the site is published on Cloudflare, run these commands to build and preview it locally.

```sh
npm run build:technical-docs
unzip .data/publish/technical-docs.zip -d .data/publish/technical-docs
python3 -m http.server 8080 --bind 127.0.0.1 --directory .data/publish/technical-docs
```

Open [the documentation preview](http://127.0.0.1:8080) and choose **Try in Builder** in an example. For deployment, publish the extracted site with `index.html` at the root. Extract a fresh ZIP into an empty directory before previewing or deploying an update.

The [showcase project](public/examples/ui-builder-showcase.json) builds separately with `npm run build:showcase`. Its archive is `.data/publish/showcase.zip`.

## Packages

| Area                 | Packages                                                                                                                                                                                             |
| -------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Project model        | [Core](packages/core/README.md), [Project Preset](packages/project-preset/README.md)                                                                                                                 |
| Storefronts          | [Commerce](packages/commerce/README.md), [Commerce UI](packages/commerce-ui/README.md)                                                                                                               |
| Dashboards           | [Dashboard](packages/dashboard/README.md), [Dashboard UI](packages/dashboard-ui/README.md)                                                                                                           |
| Blocks and Vue tools | [Landing Pages](packages/landing-pages/README.md), [Code UI](packages/code-ui/README.md), [Vue Runtime](packages/vue-runtime/README.md)                                                              |
| Export               | [Codegen](packages/codegen/README.md), [Shared Web Export](packages/export-web-shared/README.md), [HTML Export](packages/export-web-html/README.md), [Vue Export](packages/export-web-vue/README.md) |
