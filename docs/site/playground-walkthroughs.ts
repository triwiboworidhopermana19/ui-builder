import { introEditedHeading } from './playground-examples'

type Walkthrough = {
  title: string
  advanceOnCompletion?: boolean
  steps: readonly (readonly [title: string, instruction: string, focus: string])[]
}

const mobileHeadingWalkthrough: Walkthrough = {
  title: 'Style a heading on mobile',
  steps: [
    [
      'Choose the style scope',
      'Choose Mobile only in Apply styles to. The next step will edit that width.',
      'mobile-heading',
    ],
    [
      'Set the mobile font size',
      'Set Font size to 24 px. You can compare this change on the canvas in the next step.',
      'heading-font-size',
    ],
    [
      'Check Mobile',
      'Choose Mobile to see the 24 px heading on the phone canvas.',
      'mobile-viewport',
    ],
    [
      'Check Desktop',
      'Choose Desktop. The heading should still use its original desktop size.',
      'desktop-viewport',
    ],
  ],
}

const playgroundWalkthroughs: ReadonlyMap<string, Walkthrough> = new Map([
  [
    'example-storefront-header',
    {
      title: 'Save a delivery location',
      steps: [
        [
          'Find the delivery control',
          'Select Delivery location in the header. Its Label is editable in Properties.',
          'delivery-location-label',
        ],
        [
          'Check the header on a phone',
          'Choose Mobile. The two rows wrap to keep the controls within the viewport.',
          'mobile-viewport',
        ],
        [
          'Use a location at checkout',
          'Open Website Preview. Set Portland and 97201 in Delivery location and save. Add a product to the bag, open Bag, then choose Go to checkout. Check the City and Postal code fields.',
          'website-preview',
        ],
      ],
    },
  ],
  [
    'example-table-date-range',
    {
      title: 'Apply an order date range',
      steps: [
        [
          'Choose the date column',
          'Check that Table column matches Order date, the first header of the example table.',
          'date-column',
        ],
        [
          'Filter the sample orders',
          'Open Website Preview. Set Start date to April 8, 2026 and End date to April 12, 2026. Choose Apply to see two orders, then choose Clear to restore all four.',
          'website-preview',
        ],
      ],
    },
  ],
  [
    'example-editor',
    {
      title: 'Make your first edit',
      steps: [
        [
          'Edit the hero heading',
          'Set Text to “Welcome to Field Notes Studio.” The heading changes on the canvas.',
          'hero-heading',
        ],
        [
          'Add the FAQ',
          'Choose Add FAQ section. The section and its questions are added together.',
          'faq-section',
        ],
        [
          'Set a phone width',
          'Choose Mobile in the viewport controls to check the page at phone width.',
          'mobile-viewport',
        ],
        [
          'Check mobile navigation',
          'Open Preview and press Explore our work. The next page opens at the same width.',
          'website-preview',
        ],
        [
          'Save your edits',
          'Choose Save project JSON to download an editable copy of the site.',
          'save-project',
        ],
        [
          'Reopen the saved project',
          'Choose Import JSON and open the downloaded file. Check the new heading on Home.',
          'import-project',
        ],
      ],
    },
  ],
  [
    'example-intro',
    {
      title: 'Try a small page',
      advanceOnCompletion: true,
      steps: [
        [
          'Change the heading',
          `Set Text to “${introEditedHeading}” and check the heading on the canvas.`,
          'sample-heading',
        ],
        [
          'Add a page',
          'Choose Add page. Enter About in Name, leave Home page unchecked, then choose Save page.',
          'add-page',
        ],
        [
          'Return to Home',
          'About is saved. Choose Home in the highlighted Page selector to add the link there.',
          'page-select',
        ],
        [
          'Insert a Button',
          'Choose Add Button in the Library. The Builder selects the new button for you.',
          'button-element',
        ],
        [
          'Set the button action',
          'With the button selected, set On press to Go to page in Properties → Actions.',
          'new-button-action',
        ],
        [
          'Choose the destination',
          'Set Destination to About. This is the page the button will open.',
          'new-button-destination',
        ],
        [
          'Test the link',
          'Open Preview and click Continue. About opens as a blank page because it has no content yet.',
          'website-preview',
        ],
      ],
    },
  ],
  [
    'example-library',
    {
      title: 'Explore the Library',
      steps: [
        [
          'Insert a Code panel',
          'Choose Add Code panel. A second code panel appears on the page.',
          'code-panel',
        ],
        [
          'Edit the new layer',
          'Replace Code with `npm run build`. The new panel updates and Vue template keeps its original snippet.',
          'new-panel-code',
        ],
      ],
    },
  ],
  [
    'example-library-blocks',
    {
      title: 'Add and customize an FAQ block',
      steps: [
        [
          'Add a second FAQ',
          'Choose the highlighted Add FAQ section button to place a second FAQ on the page.',
          'faq-section',
        ],
        [
          'Edit the question',
          'In the first FAQ, replace the highlighted Question with “How long does delivery take?”',
          'faq-question',
        ],
        [
          'Edit the answer',
          'In the highlighted Answer field, enter “Orders ship in two business days.”',
          'faq-answer',
        ],
        [
          'Compare the two sections',
          'Open the highlighted Preview button and expand the delivery question. Check that the other FAQ still asks “When is it available?”',
          'website-preview',
        ],
      ],
    },
  ],
  [
    'example-library-reuse',
    {
      title: 'Create and update a linked copy',
      steps: [
        [
          'Save the card as a component',
          'Choose Save as component. Keep the name Delivery card and choose Save component.',
          'save-delivery-card',
        ],
        [
          'Place another copy',
          'Choose Add copy under Delivery card. The canvas now has two cards linked to the same main component.',
          'add-delivery-copy',
        ],
        ['Edit the main card', 'Choose Edit main to open the shared design.', 'edit-delivery-main'],
        ['Change its title', 'Set Title to “Delivery and returns.”', 'main-card-title'],
        [
          'Apply it to both copies',
          'Choose Apply changes and check both card titles.',
          'apply-reusable',
        ],
      ],
    },
  ],
  [
    'example-stock-message',
    {
      title: 'Change the Stock notice message',
      steps: [
        [
          'Edit Message',
          'In the highlighted Message field, replace “Ready to ship” with “Ships tomorrow.” Check the new message on the canvas.',
          'stock-message',
        ],
        [
          'Find the saved value',
          'Choose Save project JSON. Open the file and find “Ships tomorrow” in the Stock notice layer’s `props.text` field.',
          'save-project',
        ],
      ],
    },
  ],
  [
    'example-stock-assets',
    {
      title: 'Add a photo to the Stock notice',
      steps: [
        [
          'Use the bundled image',
          'In Photo, enter `/library/coastal-trail.webp` and press Tab to apply it.',
          'sample-photo',
        ],
        [
          'Check the image in Preview',
          'Open Preview. The sample photo should appear beside the Stock notice message.',
          'website-preview',
        ],
      ],
    },
  ],
  [
    'example-inventory',
    {
      title: 'Try the Stock notice',
      steps: [
        [
          'Insert a notice',
          'Choose Add Stock notice. The new notice starts with “Ready to ship.”',
          'stock-notice',
        ],
        [
          'Edit the message',
          'Set Message to “Ships tomorrow.” The selected notice updates on the canvas.',
          'new-notice-message',
        ],
        [
          'Show a stock warning',
          'Turn on Low stock. The new notice should switch from green to amber.',
          'new-notice-stock',
        ],
        [
          'Check the result',
          'Open Preview. Look for the amber notice with your new message.',
          'website-preview',
        ],
      ],
    },
  ],
  [
    'example-code-panel',
    {
      title: 'Try the Code panel fields',
      steps: [
        [
          'Paste a long line of code',
          'Set Code to `<p>Orders placed before noon ship the same day and arrive within two business days.</p>`.',
          'edit-code',
        ],
        [
          'Wrap a long line',
          'Turn on Wrap long lines. At a narrow width, the snippet can wrap without changing its text.',
          'wrap-lines',
        ],
      ],
    },
  ],
  [
    'example-catalog',
    {
      title: 'Edit a linked product',
      steps: [
        [
          'Open the linked record',
          'Choose Edit product details to open the Studio Mug record behind the card.',
          'edit-product',
        ],
        ['Change one price', 'Enter `$28.00` in Fallback price.', 'product-price'],
        [
          'Save the product',
          'Save the record. Featured product now shows `$28.00`.',
          'save-product',
        ],
        [
          'Check both cards',
          'Choose Catalog in the Page selector. The second card should show the same `$28.00`.',
          'page-select',
        ],
      ],
    },
  ],
  [
    'example-actions',
    {
      title: 'Test a button action',
      steps: [
        [
          'Change the destination',
          'Destination currently points to Our work. Choose Home to make the button stay on this page.',
          'button-destination',
        ],
        [
          'Test the change',
          'Open Preview and press Explore our work. The page stays on Home because that is the destination you set.',
          'website-preview',
        ],
      ],
    },
  ],
  [
    'example-panels',
    {
      title: 'Try the configured workspace',
      steps: [
        [
          'Use Page layers',
          'Set Text to “Hello from the studio.” The guide found Hero heading in the tab labeled Page layers.',
          'hero-heading',
        ],
        [
          'Open Components',
          'Choose Add Text in the Components tab. Look for the new item in Page layers.',
          'text-component',
        ],
      ],
    },
  ],
  [
    'example-layer-tree',
    {
      title: 'Inspect the layer tree',
      steps: [
        [
          'Expand Welcome panel',
          'Look under the highlighted Welcome panel for its heading and disclosure. Use the chevron beside the panel to expand it if needed.',
          'welcome-layer',
        ],
        [
          'Try the disclosure',
          'Open Preview and select “What belongs to this container?” to see its answer.',
          'website-preview',
        ],
      ],
    },
  ],
  [
    'example-responsive',
    {
      title: 'Check the responsive layout',
      steps: [
        [
          'View the row on a phone',
          'Choose Mobile. With Stack on Mobile enabled, the two cards appear one above the other.',
          'mobile-viewport',
        ],
        [
          'Switch off stacking',
          'Turn off Stack on Mobile. Check the cards in a row at phone width, then turn stacking back on.',
          'stack-on-mobile',
        ],
        ['Try a loading state', 'Enable Skeleton loader for the container.', 'skeleton-loader'],
        [
          'See the skeleton',
          'Turn on Show loading states in Editor preview to see the placeholder in place of the content.',
          'show-loading-states',
        ],
      ],
    },
  ],
  [
    'example-shared',
    {
      title: 'Try shared sections and components',
      steps: [
        [
          'Edit the shared header',
          'Set Text to “Field Notes Studio.” Home uses this shared header.',
          'shared-heading',
        ],
        [
          'Check the other page',
          'Choose About. Its header shows the new text from Home.',
          'page-select',
        ],
        [
          'Place the first card',
          'Choose Add copy under Service card to place a card on About.',
          'add-service-copy',
        ],
        [
          'Place the second card',
          'Choose Add copy again. The second copy is selected.',
          'add-service-copy',
        ],
        [
          'Customize one copy',
          'Set Title to “Service guide.” This changes the selected copy only.',
          'service-copy-title',
        ],
        ['Open the main component', 'Choose Edit main under Service card.', 'edit-service-main'],
        ['Change the shared title', 'Set Title to “Studio services.”', 'service-main-title'],
        [
          'Apply and compare',
          'Choose Apply changes. The first copy now says “Studio services.” Your edited copy keeps “Service guide.”',
          'apply-reusable',
        ],
      ],
    },
  ],
  [
    'example-persistence',
    {
      title: 'Save and restore an edit',
      steps: [
        ['Make a change', 'Set Text to “My saved page” and check the new heading.', 'hero-heading'],
        [
          'Save the project',
          'Use Save project JSON in the toolbar to download the editable project.',
          'save-project',
        ],
        [
          'Restore the file',
          'Choose Import JSON and open the downloaded file. Confirm the heading still shows your edit.',
          'import-project',
        ],
      ],
    },
  ],
  [
    'example-export',
    {
      title: 'Export a practice site',
      steps: [
        [
          'Check the disclosure',
          'Open Preview and expand “What belongs to this container?” so you know what to look for in the export.',
          'website-preview',
        ],
        [
          'Review project checks',
          'Wait for the checks to finish. Fix any reported issues before preparing the download.',
          'project-checks',
        ],
        [
          'Prepare an export',
          'Choose HTML website or Vue source, then choose Prepare export. Wait for the export to be ready.',
          'prepare-export',
        ],
        [
          'Download the files',
          'Choose Download ZIP. Extract it, open the site using the instructions in this chapter, and check the disclosure.',
          'download-export',
        ],
      ],
    },
  ],
])

export function playgroundWalkthrough(exampleId: string, focus?: string) {
  if (exampleId === 'example-editor' && focus === 'mobile-heading') {
    return mobileHeadingWalkthrough
  }

  return playgroundWalkthroughs.get(exampleId)
}
