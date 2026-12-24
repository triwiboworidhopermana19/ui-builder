# Editor guide

## Build and style a page

Use **Library → Components** to browse or search for an individual component. Choose a component to append it to the canvas, where it is selected automatically. Select a component on the canvas or in Layers to change its fields in Properties. The canvas updates as you type and saves automatically in your browser. Reload the same site in the same browser profile to restore your blocks and their settings.

Use **Card** for a title and description, **Badge** for a short label, and **Alert** for a message with a title. Badges and alerts offer Neutral, Info, Success, and Warning tones. Use **Accordion** for a question and answer, then open the item in Preview to try it.

**Image** supports an HTTP(S) URL or a project-relative path, plus alt text, caption, aspect ratio, and crop. **Quote** supports attribution, **Statistic** pairs a value with a label, **List** turns separate lines into bullets or numbers, and **Divider** adds a solid or dashed rule with an optional label.

In **Properties**, use **Content** for text and heading level, **Appearance** for settings such as size, alignment, and variant, and **Behavior** for options like opening an accordion by default. The available settings depend on the selected component. Heading level and visual size can be set independently. **Mobile size** lets a heading use a different size at viewport widths of 640 px or less.

Open **Properties → Design** and use **Apply styles to** to choose **All sizes**, **Mobile only**, or **Tablet & Desktop**. Choosing a specific size switches the canvas to a matching view. **Reset** removes the changes for that size so it uses **All sizes** again. For a linear gradient, drag a stop or enter its exact position and color. Expand **Motion** to set an animation, duration, or delay.

Use **Library → Blocks** to insert an editable **Feature grid**, **FAQ section**, or **Announcement**. Click a block to add it to the main canvas or drag it to a container. The section arrives as one group of layers, and **Undo** removes the whole insertion in one step. Feature grid cards stack on Mobile by default.

**Photo spotlight** pairs a bundled image with editorial copy, **Results summary** places two statistics side by side, and **Getting started** combines a divider, numbered steps, and a reminder. Photo spotlight and Results summary stack on Mobile.

## Reuse

For a header, footer, or other top-level container, choose **Share across pages** in Properties. Add it to another page from **Reuse → Page sections**. Editing the section on any page updates all pages that use it. Choose **Make independent** to edit it on just one page.

For a product card or any layer you want to copy, choose **Save as component** in Properties. The first copy stays on the page. Add more from **Reuse → Components**. In Properties, use **Copy options** to reset a layer to its default, promote its settings to the default, or unlink the copy.

Choose **Edit main component** in Properties or **Edit main** from **Reuse → Components**. Edit the default properties or change the layers, then choose **Apply changes** to update linked copies across pages. Copies keep their overrides for layers that still exist. **Cancel** discards the draft.

To remove one copy, select it in Layers and choose **Remove copy**. If a layer inside it is selected, choose **Select copy** in Properties first. To remove the saved component from **Reuse → Components**, choose **Remove**. Its copies stay on their pages as independent layers. Both actions support **Undo**.

## Layers and containers

Drag a component from the Components panel onto the canvas to insert it at the green line. To reorder blocks already on the canvas, drag a block by its grip or use the up and down buttons.

Add a **Container** and drop palette items or existing blocks inside its dashed area. Containers can also hold other containers. Drag a child by its grip to move it back to the main canvas. Deleting a container removes its contents, and **Undo** restores the whole group.

The **Layers** panel shows the canvas in document order, with nested blocks indented under their containers. Select a layer to highlight it on the canvas and edit it in Properties. Drag a layer by its grip and drop it on the center of a container row to move it to the end of that container. Drop near the top or bottom of a row to place it before or after that layer. You can also use **↑** and **↓** to move the selected layer within its current container or on the main canvas. These moves are saved automatically and support **Undo** and **Redo**.

Use the arrow on a container row to show or hide its child layers. This changes only the Layers panel. Dropping a layer into a collapsed container opens it so you can see where the layer landed.

Select a layer and choose **Rename** to give it a custom name in the Layers panel. Clear the name and save to restore the default label. Layer names are saved with the layout and included in JSON exports. Renaming does not change the component’s page content.

Use **Search layers** to filter by name or the text shown on a layer row. Matching text is highlighted, and matches inside collapsed containers appear with their parent containers. Clear the search or press **Escape** in the search box to return to the full Layers panel with your previous collapse settings.

Select a container to switch between **Column** and **Row**, set the gap between children and the padding around them, or choose a background color. **Clear** restores a transparent background. These settings are included in autosave, JSON exports, and undo history.

Enable **Stack on Mobile** on a row container to arrange its children vertically at viewport widths of 640 px or less.

## Preview and edit history

Select **Desktop** (1280 × 800), **Tablet** (768 × 1024), or **Mobile** (390 × 844) to set the viewport for the canvas and previews. Use **Canvas zoom** for a closer look while editing. Zoom preserves the selected viewport dimensions.

Choose **Preview** to see the website rendered with the same markup, compiled Tailwind CSS, and browser interactions used by the HTML and Vue exports. Use **Editor preview** when you want to select elements or simulate loading states. Both previews have **Back to editor** to resume editing with your selection and undo history.

Select a block and choose **Duplicate component** in Properties to insert a copy immediately after it in the same container or on the main canvas. Duplicating a container copies its settings and all of its contents. Choose **Delete component** to remove the selected block.

Use **Undo** and **Redo** to step through additions, deletions, reordering, and text edits. Outside the text field, press **Cmd/Ctrl+Z** to undo and **Cmd/Ctrl+Shift+Z** to redo. **Ctrl+Y** also redoes a change on Windows and Linux. History resets when you reload.

## Skeleton loaders

Select any container and enable **Skeleton loader** under **Properties → Container settings**. In **Editor preview**, check **Show loading states** to see loading placeholders at the current device size. Clear the checkbox to see the content. The canvas stays editable throughout.

Import `setSkeletonLoading` from `assets/skeleton-loading.js` in an HTML export or `src/runtime/skeleton-loading.ts` in a Vue export. Pass an element marked `data-skeleton` and a boolean to show or clear its loading state. Authored skeleton containers start with their content visible. To import the module in an HTML export, serve the site over HTTP.

## Import and export

Choose **Save project JSON** to download a copy of your canvas as `canvas.json`. **Import JSON** opens a saved canvas file and replaces the current layout. Use **Undo** if you want to restore the previous canvas. Invalid files leave the current canvas in place.

Choose **Export → HTML website** for a ZIP of the project’s pages, CSS, local assets, and browser interactions. Unzip it and open `index.html`. Choose **Export → Vue source** for editable Vue pages and reusable sections in a Vite project. Run `npm install` and `npm run dev` from the unzipped Vue project.

Vue exports use one PascalCase TypeScript single-file component for each shared component, with typed props for instance values and a variant for each layout shape. Recognized component roles use names such as `Footer.vue`, `Navigation.vue`, and `StorefrontHeader.vue`. Other components use their saved names in PascalCase. Layers duplicated with **Duplicate** reuse a component when their rendered structure matches. To check the generated types, run `npm run typecheck` in the exported Vue project.

Generated product routes share `src/pages/product/ProductPage.vue`. Each route loads a `Product` from `src/data/products.ts` and passes it to the page. The type is defined in `src/data/product-contract.ts` so you can map an existing API to it. Designer-authored sections export as editable templates in `src/components/`. The page uses ordinary Vue props for product content and shares the same template wherever the layout matches. The exporter recognizes these routes automatically when a product card opens its detail page.

HTML exports put reusable markup in `assets/components.js`. The pages reference those templates and pass in values such as product names, links, and images. Edit a shared template once to update its occurrences across the exported site. You can open the HTML files directly with JavaScript enabled.

HTML product links use `product.html?slug=…`. Edit the shared layout in `product.html` and the local catalog in `assets/products.js`. The page uses the slug to display the matching product, gallery, and purchase options.

Add your styles to `assets/custom.css` in HTML exports or `src/styles/custom.css` in Vue exports. Both load the custom stylesheet after the generated styles.

Try checkout with sample delivery details in **Preview** or either web export. The demo bag and receipt stay in the browser. The exported checkout shows its skeleton briefly before displaying the form and summary.

Both formats include responsive styling, page navigation, accordions, carousels, search, and charts from saved project data. Review the export report for features that need an integration and images that could not be bundled. The report is also included in `EXPORT-NOTES.md`.
