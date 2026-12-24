# @ui-builder/commerce-ui

This workspace package extends UI Builder with storefront preview, demo checkout, and shared product previews. It is bundled by the repository's Vue app.

- The editor registers components from `@ui-builder/commerce-ui/blocks` against the existing layout keys.
- The preview host supplies its button, image, layer, and viewport renderers through `@ui-builder/commerce-ui/host`. The package uses Core for layouts, Commerce for catalog records, and Vue Runtime for shared page behavior.
- Import [Pasar Sela](../../public/examples/pasar-sela.json) or [Dovetail House](../../public/examples/dovetail-house.json) to try the storefront in the editor.

The [Library asset manifest](assets/library/assets.json) lists the Marketplace, Pasar Sela, and testimonial images. Edit the originals in `assets/library/`. From the editor root, run `npm run assets:publish` to refresh the public copies.

See the [maintenance guide](AGENTS.md) for storefront and mobile verification.
