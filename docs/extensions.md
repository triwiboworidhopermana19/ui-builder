# Builder extensions

An extension is trusted source code installed by the host at build time. An extension can contribute component fields and Vue views, plus shared markup, styles, and browser behavior for HTML and Vue exports. Each host constructs its own registry. The project stores component keys and field values as JSON.

## Add your first custom component

Build a **Stock notice** that shows a message. You’ll add it to the Library, edit the message in Properties, and see that value in the saved project and both website exports.

### 1. Create a Vue component that takes a message

Create `packages/inventory-ui/` and copy in the [sample package manifest](examples/inventory-ui/package.json). The manifest names the package `@ui-builder/inventory-ui` and exposes `index.ts` as its public entry point. Add `StockNoticeBlock.vue` beside it.

```vue
<script setup lang="ts">
defineProps<{ text: string }>()
</script>

<template>
  <p>{{ text }}</p>
</template>
```

For a complete starting point, copy `docs/examples/inventory-ui/` to `packages/inventory-ui/` on a fresh workspace, then start at step 3. The supplied package includes the optional fields and web renderer described later.

### 2. Turn the `text` prop into an editor field

In `index.ts`, define the extension ID and put the component under the name `'stock-notice'`. Declare the `text` field so the Builder knows how to edit the Vue prop.

```ts
import { extensionApiVersion, type BuilderExtension } from '@ui-builder/core'
import type { VueExtensionComponent } from '@ui-builder/vue-runtime/extensions'
import StockNoticeBlock from './StockNoticeBlock.vue'

export const inventoryExtension = {
  id: 'inventory',
  apiVersion: extensionApiVersion,
  components: {
    'stock-notice': {
      label: 'Stock notice',
      category: 'Inventory',
      fields: [
        {
          key: 'text',
          label: 'Message',
          section: 'Content',
          control: 'text',
          defaultValue: 'Ready to ship',
        },
      ],
      component: StockNoticeBlock,
    },
  },
} satisfies BuilderExtension<VueExtensionComponent>
```

The Library displays **Stock notice**. The Builder combines the extension ID and component name into the saved layer type `inventory/stock-notice`. Keep both names stable so the editor can reopen saved projects.

The author sees **Message** in Properties. Editing it changes `props.text` in the saved layer and updates the Vue component’s `text` prop. A newly inserted notice starts with **Ready to ship** because that’s the field’s default.

### 3. Register the package with the Builder

Run these commands from the repository root.

```sh
npm pkg set 'dependencies.@ui-builder/inventory-ui=0.1.0'
npm install
```

In [`src/features/editor/host-extensions.ts`](../src/features/editor/host-extensions.ts), import `inventoryExtension` and add it to `hostExtensions`. Keep any other entries.

```ts
import { codeUiExtension } from '@ui-builder/code-ui'
import { inventoryExtension } from '@ui-builder/inventory-ui'

export const hostExtensions = [codeUiExtension, inventoryExtension] as const
```

The host uses that list to load components into the Library and look up saved layer types. The documentation’s live Stock notice example already has this registration. Your local Builder uses its own host list.

### 4. Insert, edit, and reopen a layer

1. Run `npm run dev`. Open **Library → Elements**, search for **Stock notice**, and insert it. The canvas should show **Ready to ship**.
2. With the notice selected, open **Properties → Content** and change **Message** to **Ships tomorrow**. Check that the canvas updates.
3. Choose **Save project JSON**. In `canvas.json`, look in the page’s nodes for the following layer. Your layer will have its own ID. The complete sample also saves the optional fields.
4. Reopen the file through **Import JSON**. Check that **Ships tomorrow** still appears on the canvas.

```json
{
  "id": "stock-notice-layer",
  "type": "inventory/stock-notice",
  "props": {
    "text": "Ships tomorrow"
  }
}
```

### 5. Render the same layer on the web

The Vue view renders the layer in the editor. **Preview** and both export formats use the shared web renderer to turn the saved layer into website markup. Add the following `web` property beside `component` in the `'stock-notice'` entry.

```ts
web: {
  render: ({ props, element }) => element('p', {}, props.text),
},
```

Import the `WebExtensionComponent` type from `@ui-builder/export-web-shared` and update the declaration to `satisfies BuilderExtension<VueExtensionComponent & { web: WebExtensionComponent }>`. Passing `props.text` to `element()` lets the exporter escape the authored text.

If you copied the complete sample, use its included renderer. Open **Preview** and check the edited message. Under **Export**, select **HTML website**, choose **Prepare export**, then **Download ZIP**. Repeat for **Vue source**. In the extracted HTML folder, open `index.html`. In the extracted Vue project, run `npm install`, `npm run typecheck`, and `npm run dev`. Both should show **Ships tomorrow**.

### 6. Add a stock warning and photo

The [complete sample](examples/inventory-ui/) extends the same component in three files.

- [`index.ts`](examples/inventory-ui/index.ts) adds the `lowStock` toggle and the `photo` image-source field. In the web renderer, `asset(props.photo)` resolves the image URL for the output format.
- [`StockNoticeBlock.vue`](examples/inventory-ui/StockNoticeBlock.vue) shows the optional photo and sets `data-low-stock` to match the renderer.
- [`stock-notice.css`](examples/inventory-ui/stock-notice.css) styles the notice. The Vue view loads the stylesheet and the web renderer imports the same file as a string with `?raw`.

With the complete sample installed, open **Properties → Content → Component options** and turn on **Low stock**. Set **Photo** in Content. Reopen the saved project and verify that the warning color and image appear in Preview and both exports. If you’re sharing the package, include its own `AGENTS.md` and maintenance skill. Use the [extension integration test](../test/integration/builder-extensions.test.mjs) as a starting point for checking registration, saved props, and image bundling.

## Add a component

Create a package with its own `AGENTS.md` and `.agents/skills/` maintenance skill. Export the extension from a public package entry point. The extension ID and component name use lowercase letters, digits, and hyphens. A saved layer uses the combined key, such as `status/notice`, so keep those names stable.

```ts
import { extensionApiVersion, type BuilderExtension } from '@ui-builder/core'
import type { VueExtensionComponent } from '@ui-builder/vue-runtime/extensions'
import type { WebExtensionComponent } from '@ui-builder/export-web-shared'
import StatusNotice from './StatusNotice.vue'

export const statusExtension = {
  id: 'status',
  apiVersion: extensionApiVersion,
  components: {
    notice: {
      label: 'Status notice',
      category: 'Feedback',
      fields: [
        {
          key: 'text',
          label: 'Message',
          section: 'Content',
          control: 'text',
          defaultValue: 'Ready',
        },
      ],
      component: StatusNotice,
      web: {
        render: ({ props, element }) => element('p', { class: 'status-notice' }, props.text),
        styles: '.status-notice { color: var(--theme-muted, #4b5563); }',
      },
    },
  },
} satisfies BuilderExtension<VueExtensionComponent & { web?: WebExtensionComponent }>
```

`StatusNotice.vue` receives `text` and renders it using Vue interpolation. Import `statusExtension` through its package entry point and add it to the [editor’s extension list](../src/features/editor/host-extensions.ts). The list feeds the Library, Properties, project reader, and both exporters. For a headless consumer, pass `createExtensionRegistry([statusExtension])` as the second argument to `parseProjectJson` and as `ExportOptions.extensions`. Pass the component’s `web` descriptor under its saved key in `WebExportResources.extensions`.

The first field is `text` with a text or textarea control. Other fields can use text, textarea, select, toggle, color, or image-source controls. Use camelCase field keys. Project validation applies field defaults and drops undeclared props. An image-source field is collected for export, and the renderer can resolve it with `asset(props.imageSource)` or the appropriate field name.

## Ship Library images

Put images in a directory beside the package's asset manifest. For example, put `cover.webp` in `assets/library/my-template/` and add this field to `assets/library/assets.json`.

```json
{
  "directories": ["my-template"]
}
```

Export the manifest as `"./library-assets": "./assets/library/assets.json"` in `package.json`. If the package uses a `files` allowlist, include `assets/library` so that the manifest and images ship with it. Choose a distinct lowercase, hyphenated directory name for each template.

Once the package is a direct editor dependency, the editor's postinstall hook copies its declared folders into `public/library/`. Use `/library/my-template/cover.webp` in saved layers and image fields. Run `npm run assets:publish` to refresh the copies after changing images in a workspace package. The editor also publishes the assets at the start of development and production builds, including after installs with `--ignore-scripts`.

## Add browser behavior

The optional `web.runtime` descriptor supplies an `html` JavaScript function expression and a `vue` TypeScript module with a default mount function. Both receive `{ root, signal }` for each rendered instance. Bind events with `root.addEventListener(name, listener, { signal })` and clear timers on abort. For a typed Vue module, import `RuntimeContext` from `../../extensions` in the generated file or declare the equivalent type. Keep the function source in the extension package and keep the HTML output usable from disk.

Build markup with the provided `element` helper and pass authored values as text or validated attributes. Keep tag names, attribute names, stylesheets, and executable source fixed in the feature package. An export reports the component key when its web renderer is missing.

## Package boundaries

Start with one UI package when a feature reads authored display fields. If the feature needs data validation, shared types, or business rules, put those in a companion model package. For example, `@ui-builder/commerce` owns the catalog, checkout contracts, and templates. `@ui-builder/commerce-ui` owns the Vue storefront components and theme.

- Core validates namespaced components and their fields. It accepts the registry as an input to parsing.
- Codegen reads the registry to prepare validated layers and collect declared assets. Hosts can supply `ExportOptions.prepareProject` when they need a preset reader or feature-generated pages. Adapters consume serializable page extension data and images from that preparation.
- The editor pairs registered definitions with Vue components. The web adapters consume shared markup and include behavior for the components in the output.
- New extensions use public package exports. Core stays independent of feature packages. The standard exporters use the Commerce and Dashboard models for their shipped storefront and reporting formats.

The standard editor uses `@ui-builder/project-preset` to install its shipped definitions and read established component keys, catalog records, and layout variants. The namespaced registry remains the entry point for new component contributions. [Feature packages](development.md#feature-packages)

Use the [extension integration test](../test/integration/builder-extensions.test.mjs) as a reference for exercising JSON restore and both exports.
