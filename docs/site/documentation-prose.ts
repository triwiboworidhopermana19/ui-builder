import { editorGuideHref } from './guide-links'

const inlineMarkup =
  /`(?<code>[^`\n]+)`|\*\*(?<strong>[^*\n]+)\*\*|\[(?<label>[^\]\n]+)\]\(builder:(?<example>example-[a-z0-9-]+)\/(?<focus>[a-z0-9-]+)\)/g

function renderInlineMarkup(text: Text, editorUrl: URL) {
  const value = text.data
  const matches = [...value.matchAll(inlineMarkup)]

  if (!matches.length) {
    return
  }

  const document = text.ownerDocument
  const content = document.createDocumentFragment()
  let end = 0

  for (const match of matches) {
    const [markup] = match
    const { code, strong, label, example, focus } = match.groups ?? {}
    const index = match.index

    content.append(value.slice(end, index))

    if (code !== undefined) {
      const snippet = document.createElement('code')
      snippet.className = 'docs-inline-code'
      snippet.textContent = code
      content.append(snippet)
    } else if (strong !== undefined) {
      const emphasis = document.createElement('strong')
      emphasis.textContent = strong
      content.append(emphasis)
    } else if (label && example && focus) {
      if (editorUrl.protocol === 'file:') {
        content.append(label)
      } else {
        const link = document.createElement('a')
        link.className = 'docs-inline-guide'
        link.setAttribute('aria-haspopup', 'dialog')
        link.href = editorGuideHref(editorUrl, example, focus)
        link.textContent = label
        content.append(link)
      }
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
