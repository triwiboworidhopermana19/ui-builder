import { readFile } from 'node:fs/promises'
import { stripTypeScriptTypes } from 'node:module'
import { expect, test } from '../helpers/browser-coverage.mjs'
import { openExport } from '../helpers/web-export.mjs'

test('the exported carousel supports keyboard and mouse navigation at swipe widths', async ({
  page,
  baseURL,
}) => {
  const source = new URL(
    '../../packages/export-web-shared/assets/runtime/carousel.ts',
    import.meta.url,
  )
  const carousel = stripTypeScriptTypes(await readFile(source, 'utf8'), {
    mode: 'transform',
    sourceMap: true,
    sourceUrl: source.href,
  })
  const core = await readFile(
    new URL(import.meta.resolve('@ui-builder/export-web-shared/assets/runtime/core.js')),
    'utf8',
  )
  const slides = Array.from({ length: 5 }, (_, index) => `<div>Product ${index + 1}</div>`)

  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.setViewportSize({ width: 768, height: 700 })
  await openExport(page, baseURL, {
    'index.html': `<!doctype html>
      <style>
        [data-carousel-strip] { display: flex; width: 300px; height: 80px; overflow: auto;
          --carousel-swipe-tablet-columns: 3; }
        [data-carousel-strip] > div { flex: 0 0 calc(100% / var(--slides)); }
      </style>
      <main>
        <section data-carousel data-columns="4" aria-label="Featured products">
          <div data-carousel-strip tabindex="0">${slides.join('')}</div>
          <span data-carousel-count></span>
          <div data-carousel-pages></div>
          <button data-carousel-toggle></button>
          <button data-carousel-step="-1">Previous</button>
          <button data-carousel-step="1">Next</button>
        </section>
      </main>
      <script type="module" src="./start.js"></script>`,
    'carousel.js': carousel,
    'start.js': `import mountCarousel from './carousel.js';
      const runtime = (${core.trim()})();
      runtime.register('carousel', mountCarousel);
      runtime(document.querySelector('main'));`,
  })

  const strip = page.getByRole('group', { name: 'Featured products' })
  const count = page.locator('[data-carousel-count]')
  await expect(count).toHaveText('Slides 1–3 of 5')
  await expect(count).toHaveAttribute('aria-live', 'polite')
  await strip.press('End')
  await expect(count).toHaveText('Slides 3–5 of 5')
  await strip.press('ArrowRight')
  await expect(page.getByRole('button', { name: 'Next' })).toHaveAttribute('aria-disabled', 'true')
  await strip.press('ArrowLeft')
  await expect(count).toHaveText('Slides 2–4 of 5')
  await strip.press('Home')
  await expect(count).toHaveText('Slides 1–3 of 5')

  await page.setViewportSize({ width: 390, height: 700 })
  await expect(count).toHaveText('Slide 1 of 5')
  const bounds = await strip.boundingBox()
  const y = bounds.y + bounds.height / 2
  await page.mouse.move(bounds.x + 240, y)
  await page.mouse.down()
  await page.mouse.move(bounds.x + 60, y, { steps: 5 })
  await page.mouse.up()
  await expect(count).toHaveText('Slide 2 of 5')

  await page.getByRole('button', { name: 'Go to slide 1 of 5' }).click()
  await expect(count).toHaveText('Slide 1 of 5')
  await expect(page.getByRole('button', { name: 'Go to slide 1 of 5' })).toHaveAttribute(
    'aria-current',
    'true',
  )
})
