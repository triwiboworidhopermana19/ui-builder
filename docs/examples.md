# Example projects

Use **Import JSON** in the editor to open these examples.

## UI Builder documentation and showcase

Import the [technical documentation](../public/examples/ui-builder-guide.json) for developer chapters on the component registry, project model, feature packages, and web export. Import the [showcase blog](../public/examples/ui-builder-showcase.json) for case studies on Pasar Sela, Tide & Timber, and the Store dashboard.

Both examples use basic Builder elements. Open **Preview** to browse and edit the article layouts. Use the separate technical docs build to include the live examples, which are mounted at the named section anchors in the published HTML.

They also build independently from the repository root. Each command writes one publishable static ZIP and leaves the other site's output alone.

| Site                    | Build command                  | Artifact                           |
| ----------------------- | ------------------------------ | ---------------------------------- |
| Technical documentation | `npm run build:technical-docs` | `.data/publish/technical-docs.zip` |
| Showcase blog           | `npm run build:showcase`       | `.data/publish/showcase.zip`       |

Extract only the ZIP you want to publish and upload its contents to that site's static host. The HTML entry point is `index.html`. To update a site, edit its Builder project and save the JSON over its example file before rebuilding.

The technical build bundles the shared preview renderer and the Vue editor. Choose **Try in Builder** on an example to edit a temporary copy with Layers, Library, Properties, and Preview. **Reset example** restores the starter. **Source** shows the original JSON for copying. Serve the extracted site over HTTP to use the editor.

Add new fixtures in [playground-examples.ts](site/playground-examples.ts) and give each fixture a matching section anchor in the documentation project. Register extensions for the documentation editor in [host-extensions.ts](site/editor/host-extensions.ts).

## Landing page

Import [Tide & Timber Studio](../public/examples/tide-and-timber.json) from the editor toolbar to explore an editable company profile for a fictional coastal design studio. It combines a photo hero, feature cards, studio statistics, a project FAQ, and a contact section. Export your current canvas first if you want to keep a separate copy.

In **Layers**, select **Hero · Tide & Timber**, then open **Properties → Layer style** to edit its three-stop gradient. Select **Hero headline**, **Hero introduction**, or **Hero image · coastal boardwalk** to edit the timing under **Motion**. Reopen **Preview** to replay the entrance effects. Use **Mobile** to see the photo and cards stack below their headings.

## Marketplace

Import [Dovetail House](../public/examples/dovetail-house.json) to edit a storefront with six listings, product details, a bag, and demo checkout. Use **Preview** to try local checkout.

Import [Fieldwork Market](../public/examples/fieldwork-market.json) for a home-goods marketplace with six product listings, maker profiles, a shopping CTA, delivery FAQ, and linked footer. In **Preview**, add an item to the bag and choose **Go to checkout**. Use sample delivery details to place a demo order. The compact grid uses four columns on Desktop, three on Tablet, and two on Mobile.

The [multi-page Fieldwork Market example](../public/examples/fieldwork-market-pages.json) includes editable **Shopping bag** and **Checkout** pages. To make your own, add two pages and insert the matching blocks from **Library → Blocks**. For the header’s bag button, set **Actions → On press → Open shopping bag** and choose the bag page under **Destination**. Set the bag page’s checkout button to **Go to checkout** and choose your checkout page. **Buy now** uses that checkout page for the selected product and quantity while keeping the shopper’s bag intact. You can also select a built-in dialog for either action. Use **Layers** to arrange the cart items, order totals, delivery form, and surrounding content.

The example’s Home page highlights featured products and ceramic picks. To configure a **View all** link, select its button and choose **Actions → On press → Go to page**. Select the catalog page as the destination, choose its category filter under **Filter on arrival**, and set the **Starting value**.

Select a marketplace catalog layer and choose **Manage catalog** to edit its shared products. Changes to a product’s name, maker, category, description, badge, or photos appear on all its linked cards. Use **Insert card** to add an existing product to the selected catalog on a page. For an existing independent card, select its container in **Layers** and use **Save to catalog**, or choose an existing record under **Catalog product**. Card layout and styles are edited in **Layers**.

Linked products have a stable preview URL such as `?product=moss-glaze-mug`. Edit the URL slug in the product editor when you need a new address. To send a product to someone whose browser has no copy of the project, open its detail page and choose **Share product → Copy link**. The link carries a read-only snapshot of that product and opens on the same host. Generate a new link after changing the product. Shared product previews use sample checkout.

The marketplace homepage adapts the lead campaign, two collection tiles, and shopping benefits from [GreatStackDev's GoCart template](https://github.com/GreatStackDev/gocart). The Vue Builder version uses Fieldwork's own content and photography. Its feature row is also available under **Library → Blocks → Marketplace feature row**. [GoCart MIT notice](../licenses/gocart-MIT.txt).

The **Marketplace feature row** includes a three-slide hero, and **Maker spotlight slider** presents maker profiles in a second carousel. Choose **Carousel** as a container's layout to make each direct child a slide. The canvas shows one slide at a time. Use the arrows or select a slide or one of its layers in **Layers** to edit it. All slides remain in **Layers** for reordering. Preview supports arrow buttons, page dots, and swiping. **Slides per view on Desktop** controls how many slides are shown together in Preview. The **Storefront footer** block adds grouped shopping and support links with an optional dark appearance.

In a carousel's **Appearance** settings, enable **Autoplay** to advance every five seconds in Preview. Autoplay is off by default. The pause and resume control appears when reached by keyboard. With reduced motion enabled, autoplay begins paused.

Use **Library → Components → Commerce** for a **Storefront header** or **Product card**, or **Library → Blocks** for a **Marketplace catalog** or **Storefront footer**. A **Section link** points to the anchor set in a container's Appearance settings. The storefront searches the first catalog on the page, and the catalog builds its filters from the categories on its direct product cards.

Enable **Editorial product grid** in a catalog container’s Appearance settings for image-led cards and a centered heading. The heading uses the container’s **Text** field. Preview shows four products at first, with **View all** to expand the collection. Select a product image to open its details and add it to the bag.

The **Store SKU** and USD price on each product card determine what can be purchased in demo checkout. The browser keeps the bag and latest demo receipt. Demo stock limits the quantity per order.

### Pasar Sela

Import [Pasar Sela](../public/examples/pasar-sela.json) for the blue Indonesian marketplace with 12 sample products. In **Editor preview**, turn on **Show loading states** for the **Promo kilat** shelf and **Semua produk** catalog. Turn it off to browse products and try checkout with sample details.
