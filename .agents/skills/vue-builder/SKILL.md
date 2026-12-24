---
name: vue-builder
description: Extend the Vue visual editor with editor panels, a component and block library, layout documents, canvas rendering, inspector controls, or editor history.
---

# Vue builder

Use the [upstream editor](https://www.uibuilder.app/), its [panel and registry configuration](https://www.uibuilder.app/docs/quick-start), and the [upstream usage example](https://github.com/olliethedev/ui-builder#basic-usage) as functional references when adapting an editor workflow. Design an original Vue interface around the project's existing layout and controls. For each feature, decide which data belongs in the layout, which behavior belongs in a registered component, and which state belongs to the editor session.

- Store stable node IDs, registry keys, props, and ordered children in versioned JSON. Keep selection, hover, and undo bookkeeping in editor state outside the document.
- Map saved component keys to trusted Vue components in a registry. Use the same prop definitions and validation for inspector edits and imported layouts.
- Validate external documents before rendering. Handle unknown keys explicitly. Treat input as data and render text through Vue interpolation. Accept HTML, executable expressions, or arbitrary component imports only through a separately designed trust boundary.
- Keep document operations independent of Vue so ordering, nesting rules, and history can be checked with plain fixtures. Use the same renderer for the edit canvas and preview, with editor controls surrounding the rendered nodes.
- Verify editor interactions in the browser, including keyboard activation and repeated insertion from the palette.

## Library panel and starter blocks

- Keep basic component definitions in Core and feature definitions in their owning packages. The project preset supplies the inspector fields, and the editor registry maps installed keys to their Vue implementations.
- Define reusable sections as named, ID-free trees of registered components in the package that owns the feature. Generate IDs for every node at insertion and validate the resulting tree before adding it to the layout. It should remain editable through Layers and Properties and save as ordinary layout JSON.
- Route Library click and drag insertion through `insertLibraryItem` so the whole section gets one undo entry and its root is selected. Keep Library view and search state in the editor session.
- For changes to the Library, verify search, repeated insertion with distinct IDs, nested drag-and-drop into the canvas iframe, and undo of a full section. Check the resulting section at Desktop and Mobile sizes.
