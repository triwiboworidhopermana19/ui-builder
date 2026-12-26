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

Use **Library → Template** to start with a storefront, admin dashboard, landing page, company profile, or Indonesian wedding invitation. Use **Blocks** to add a ready-made section and **Elements** to add one layer. Select a layer to edit its content and spacing in **Properties**. Use **Design** for responsive styling and **Actions** to set what a button does.

## Documentation

The [technical documentation](https://ui-builder-docs.vercel.app/) covers editing pages, building components, and exporting sites. It includes interactive examples you can open in the Builder.

If a step is unclear or an export behaves differently from the preview, [share feedback](https://github.com/triwiboworidhopermana19/ui-builder/issues/new?template=preview-feedback.md). Include the example or chapter you used and what you expected to happen.

## Packages

| Area                 | Packages                                                                                                                                                                                             |
| -------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Project model        | [Core](packages/core/README.md), [Project Preset](packages/project-preset/README.md)                                                                                                                 |
| Storefronts          | [Commerce](packages/commerce/README.md), [Commerce UI](packages/commerce-ui/README.md)                                                                                                               |
| Dashboards           | [Dashboard](packages/dashboard/README.md), [Dashboard UI](packages/dashboard-ui/README.md)                                                                                                           |
| Blocks and Vue tools | [Landing Pages](packages/landing-pages/README.md), [Code UI](packages/code-ui/README.md), [Vue Runtime](packages/vue-runtime/README.md)                                                              |
| Export               | [Codegen](packages/codegen/README.md), [Shared Web Export](packages/export-web-shared/README.md), [HTML Export](packages/export-web-html/README.md), [Vue Export](packages/export-web-vue/README.md) |
