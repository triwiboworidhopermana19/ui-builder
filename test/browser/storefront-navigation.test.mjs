import { expect, test } from '../helpers/browser-coverage.mjs'
import { createProject } from '@ui-builder/project-preset'
import { importProject } from '../helpers/project-files.mjs'

const mugImage = '/library/marketplace/moss-mug.webp'

test('configured checkout page supports deep links and browser Back', async ({ page }) => {
  const project = createProject({
    version: 1,
    nodes: [
      { id: 'home-title', type: 'heading', props: { text: 'Store home' } },
      { id: 'purchase', type: 'productBuy', props: { text: 'Add to bag', sku: 'moss-mug' } },
      {
        id: 'mug-card',
        type: 'container',
        props: { text: '', layout: 'product', catalogProductId: 'mug' },
        children: [
          {
            id: 'mug-image',
            type: 'image',
            props: {
              text: 'Moss Glaze Mug',
              imageSource: mugImage,
              opensProductDetails: true,
            },
          },
          { id: 'mug-title', type: 'heading', props: { text: 'Moss Glaze Mug' } },
          { id: 'mug-buy', type: 'productBuy', props: { text: 'Add to bag', sku: 'moss-mug' } },
          {
            id: 'mug-details',
            type: 'container',
            props: { text: 'Product details', layout: 'productDetails' },
            children: [{ id: 'mug-description', type: 'text', props: { text: 'A handmade mug.' } }],
          },
        ],
      },
      {
        id: 'bag-link',
        type: 'button',
        props: { text: 'Open bag', action: { kind: 'openBag', target: 'bag' } },
      },
    ],
  })
  project.products.push({
    id: 'mug',
    name: 'Moss Glaze Mug',
    slug: 'moss-glaze-mug',
    sku: 'moss-mug',
    maker: 'Fieldwork Studio',
    category: 'Ceramics',
    description: 'A handmade mug.',
    price: '$32',
    badge: '',
    photo: { source: mugImage, alt: 'Moss Glaze Mug' },
    gallery: [],
  })
  project.pages.push({
    version: 1,
    id: 'bag',
    name: 'Bag',
    slug: 'bag',
    nodes: [
      { id: 'bag-title', type: 'heading', props: { text: 'Your bag' } },
      { id: 'cart', type: 'cartItems', props: { text: 'Your bag is empty.' } },
      {
        id: 'checkout-link',
        type: 'button',
        props: { text: 'Continue to checkout', action: { kind: 'checkout', target: 'payment' } },
      },
    ],
  })
  project.pages.push({
    version: 1,
    id: 'payment',
    name: 'Payment',
    slug: 'payment',
    nodes: [
      { id: 'payment-title', type: 'heading', props: { text: 'Configured checkout' } },
      { id: 'checkout-form', type: 'checkoutForm', props: { text: 'Checkout' } },
    ],
  })
  project.pages.push({
    version: 1,
    id: 'other-payment',
    name: 'Other payment',
    slug: 'other-payment',
    nodes: [{ id: 'alternate-form', type: 'checkoutForm', props: { text: 'Other checkout' } }],
  })

  await page.goto('/')
  await importProject(page, project, 'storefront-project.json')
  await page.getByRole('button', { name: 'Editor preview', exact: true }).click()
  const preview = page.frameLocator('iframe[title="Page preview"]')
  const productLink = preview.getByRole('link', { name: 'View details for Moss Glaze Mug' })

  await expect(productLink).toHaveAttribute('href', /product=moss-glaze-mug/)

  await productLink.click()

  await expect(preview.getByRole('heading', { name: 'Moss Glaze Mug' })).toBeVisible()
  await expect(page).toHaveURL(/product=moss-glaze-mug/)

  await page.reload()

  await expect(preview.getByRole('heading', { name: 'Moss Glaze Mug' })).toBeVisible()

  await preview.getByRole('button', { name: 'Buy now' }).click()

  await expect(page).toHaveURL(/previewPage=payment/)
  await expect(preview.getByRole('heading', { name: 'Configured checkout' })).toBeVisible()
  await expect(preview.getByText('1 × Moss Glaze Mug')).toBeVisible()

  await page.goBack()

  await expect(page).toHaveURL(/product=moss-glaze-mug/)
  await expect(preview.getByRole('heading', { name: 'Moss Glaze Mug' })).toBeVisible()

  await page.goBack()

  await expect(page).toHaveURL(/previewPage=home/)
  await expect(preview.getByRole('heading', { name: 'Store home' })).toBeVisible()

  const bagButton = preview.getByRole('button', { name: /^Open bag/ })

  await expect(bagButton).toHaveAccessibleName('Open bag, 0 items')

  const addToBag = preview.getByRole('button', { name: 'Add product to bag' })

  await expect(addToBag).toBeEnabled()

  await addToBag.click()

  await expect(bagButton).toHaveAccessibleName('Open bag, 1 item')

  await bagButton.click()
  await page.reload()

  const increase = preview.getByRole('button', { name: 'Add one Moss Glaze Mug' })
  const decrease = preview.getByRole('button', { name: 'Remove one Moss Glaze Mug' })
  const checkout = preview.getByRole('button', { name: 'Continue to checkout' })
  const bagItem = preview.getByRole('listitem').filter({ has: decrease })
  const thumbnail = bagItem.locator('img')

  await expect(thumbnail).toHaveAttribute('src', mugImage)
  await expect.poll(() => thumbnail.evaluate((image) => image.naturalWidth)).toBeGreaterThan(0)

  await increase.click()

  await expect(increase).toBeEnabled()
  await expect(bagItem.getByText('$64.00', { exact: true })).toBeVisible()

  await decrease.click()

  await expect(increase).toBeEnabled()

  await decrease.click()

  await expect(
    preview.getByText('Your bag is empty.', { exact: true }).filter({ visible: true }),
  ).toBeVisible()
  await expect(checkout).toBeDisabled()

  await page.goBack()
  await addToBag.click()
  await bagButton.click()
  await checkout.click()

  await expect(preview.getByRole('heading', { name: 'Configured checkout' })).toBeVisible()
  await expect(preview.getByText('1 × Moss Glaze Mug')).toBeHidden()
  await expect(page).toHaveURL(/previewPage=payment/)

  await page.reload()

  await expect(preview.getByRole('heading', { name: 'Configured checkout' })).toBeVisible()

  await page.goBack()

  await expect(page).toHaveURL(/previewPage=bag/)
  await expect(preview.getByRole('heading', { name: 'Your bag' })).toBeVisible()
})

for (const entry of ['page', 'dialog']) {
  test(`prototype checkout ${entry} validates Enter and saves a local receipt`, async ({
    page,
  }) => {
    const delivery = {
      name: 'Taylor Green',
      email: 'taylor@example.com',
      address: '25 Oak Lane',
      city: 'Portland',
      postalCode: '97201',
    }

    const requests = []
    page.on('request', (request) => {
      if (new URL(request.url()).pathname.startsWith('/api/commerce/')) {
        requests.push(request.url())
      }
    })

    const project = createProject({
      version: 1,
      nodes: [
        {
          id: 'mug-card',
          type: 'container',
          props: { text: '', layout: 'product' },
          children: [
            { id: 'mug-title', type: 'heading', props: { text: 'Moss Glaze Mug' } },
            { id: 'mug-price', type: 'productPrice', props: { text: '$32' } },
            { id: 'purchase', type: 'productBuy', props: { text: 'Add to bag', sku: 'moss-mug' } },
          ],
        },
        {
          id: 'open-checkout',
          type: 'button',
          props: {
            text: 'Go to checkout',
            action:
              entry === 'page' ? { kind: 'checkout', target: 'payment' } : { kind: 'checkout' },
          },
        },
      ],
    })
    if (entry === 'page') {
      project.pages.push({
        version: 1,
        id: 'payment',
        name: 'Payment',
        slug: 'payment',
        nodes: [{ id: 'delivery', type: 'checkoutForm', props: { text: 'Place order' } }],
      })
    }

    await page.goto('/')
    await importProject(page, project, 'storefront-project.json')
    await page.getByRole('button', { name: 'Editor preview', exact: true }).click()
    const preview = page.frameLocator('iframe[title="Page preview"]')
    await preview.getByRole('button', { name: 'Add Moss Glaze Mug to bag' }).click()
    await preview.getByRole('button', { name: 'Go to checkout', exact: true }).click()

    const checkout =
      entry === 'page' ? preview : preview.getByRole('dialog', { name: 'Delivery details' })

    const email = checkout.getByLabel('Email', { exact: true })
    await checkout.getByLabel('Full name').fill(delivery.name)
    await checkout.getByLabel('Street address').fill(delivery.address)
    await checkout.getByLabel('City').fill(delivery.city)
    await checkout.getByLabel('Postal code').fill(delivery.postalCode)
    await email.fill('invalid')
    await email.press('Enter')

    await expect(email).toBeFocused()
    expect(requests).toEqual([])

    await email.fill(delivery.email)
    await email.press('Enter')

    await expect(preview.getByRole('heading', { name: 'Demo order placed' })).toBeFocused()

    const savedReceipt = await page.evaluate(() =>
      localStorage.getItem('ui-builder:demo-bag:home:receipt'),
    )

    expect(JSON.parse(savedReceipt)).toMatchObject({
      id: expect.stringMatching(/^DEMO-/),
      total: 3800,
    })
    expect(savedReceipt).not.toContain(delivery.email)
    expect(requests).toEqual([])
  })
}
