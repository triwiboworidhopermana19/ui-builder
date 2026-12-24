import { renderTemplate } from '@ui-builder/codegen'
import {
  analyzeComponents,
  attributes,
  componentOverrides,
  escapeText,
  html,
  textNames,
  voidTags,
  type ElementNode,
  type MarkupNode,
  type Variant,
} from '@ui-builder/export-web-shared'
import { templates } from './generated/templates.ts'

export const componentScriptPath = 'assets/components.js'

function templateKey(variant: Variant) {
  const { name } = variant.family

  return variant.index ? `${name}:${variant.index}` : name
}

function templateText(value: string) {
  return value.replaceAll('\\', '\\\\').replaceAll('`', '\\`').replaceAll('${', '\\${')
}

function interpolate(expression: string) {
  return '${' + expression + '}'
}

function renderComponentTemplate(variant: Variant) {
  function renderNode(node: MarkupNode, path: string, parentTag: string): string {
    if (typeof node === 'string') {
      const slot = variant.bindings.get(path + '#' + (textNames[parentTag] ?? 'text'))

      return slot ? interpolate(`text(props.${slot.name})`) : templateText(escapeText(node))
    }

    const keys = new Set(Object.keys(node.attrs))

    for (const key of variant.bindings.keys()) {
      if (key.startsWith(path + '#')) {
        keys.add(key.slice(path.length + 1))
      }
    }

    const attrs = [...keys]
      .map((key) => {
        const slot = variant.bindings.get(path + '#' + key)

        return slot
          ? interpolate(`attribute(${JSON.stringify(key)}, props.${slot.name})`)
          : templateText(attributes({ [key]: node.attrs[key] }))
      })
      .join('')

    const start = `<${node.tag}${attrs}>`

    if (voidTags.has(node.tag)) {
      return start
    }

    const children = node.children
      .map((child, index) => renderNode(child, path + index + '.', node.tag))
      .join('')

    return start + children + `</${node.tag}>`
  }

  const markup = renderNode(variant.root, '', variant.root.tag)
  const name = JSON.stringify(templateKey(variant))

  const defaults = Object.fromEntries(
    [...variant.bindings.values()].map(({ name, defaultValue }) => [name, defaultValue]),
  )
  const options = variant.bindings.size
    ? `    const props = { ...${JSON.stringify(defaults)}, ...overrides }\n`
    : ''

  return `  ${name}(${options ? 'overrides' : ''}) {\n${options}    return \`${markup}\`\n  },`
}

export function createHtmlTemplates(
  pages: readonly ElementNode[],
  componentLabel: (id: string) => string,
) {
  const { instances } = analyzeComponents(pages, componentLabel)
  const used = new Set<Variant>()

  function renderPage(page: ElementNode) {
    let usesTemplates = false

    function replace(node: MarkupNode): MarkupNode {
      if (typeof node === 'string') {
        return node
      }

      const instance = instances.get(node)

      if (!instance) {
        return { ...node, children: node.children.map(replace) }
      }

      const { variant } = instance
      usesTemplates = true
      used.add(variant)

      const overrides = componentOverrides(instance)

      return {
        tag: 'template',
        attrs: {
          'data-export-component': templateKey(variant),
          ...(Object.keys(overrides).length
            ? { 'data-export-props': JSON.stringify(overrides) }
            : {}),
        },
        children: [],
      }
    }

    const markup = html(replace(page))

    return { markup, usesTemplates }
  }

  return {
    renderPage,
    renderScript: () =>
      used.size
        ? renderTemplate(templates['components.js.tpl'], {
            components: [...used].map(renderComponentTemplate).join('\n'),
          })
        : undefined,
  }
}
