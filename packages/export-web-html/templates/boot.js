/* The HTML export uses deferred scripts so the page is available at boot. */
{
  const page = document.querySelector('[data-static-export]')

  if (page) {
    globalThis.UIBuilderExport(page)
  }
}
