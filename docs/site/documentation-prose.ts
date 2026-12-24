import { editorGuideHref } from './guide-links'

const inlineMarkup = /`([^`\n]+)`|\[([^\]\n]+)\]\(builder:(example-[a-z0-9-]+)\/([a-z0-9-]+)\)/g

function renderInlineMarkup(text: Text, editorUrl: URL) {
  const value = text.data
  const matches = [...value.matchAll(inlineMarkup)]

  if (!matches.length) {
    return
  }

  const document = text.ownerDocument
  const content = document.createDocumentFragment()
  let end = 0

  for (const { 0: markup, 1: code, 2: label, 3: example, 4: focus, index = 0 } of matches) {
    content.append(value.slice(end, index))

    if (code !== undefined) {
      const snippet = document.createElement('code')
      snippet.className = 'docs-inline-code'
      snippet.textContent = code
      content.append(snippet)
    } else if (editorUrl.protocol === 'file:') {
      content.append(label)
    } else {
      const link = document.createElement('a')
      link.className = 'docs-inline-guide'
      link.href = editorGuideHref(editorUrl, example, focus)
      link.textContent = label
      content.append(link)
    }

    end = index + markup.length
  }

  content.append(value.slice(end))
  text.replaceWith(content)
}

export function mountDocumentationProse(scope: ParentNode, editorUrl: URL) {
  const prose = scope.querySelectorAll('[data-anchor="docs-article"] :is(.copy, .heading, li)')

  for (const element of prose) {
    for (const child of [...element.childNodes]) {
      if (child instanceof Text) {
        renderInlineMarkup(child, editorUrl)
      }
    }
  }
}
