import { relativeFile, renderTemplate } from '@ui-builder/codegen'
import {
  attributes,
  escapeText,
  jsLiteral,
  voidTags,
  activePathSlot,
  analyzeComponents,
  componentOverrides,
  textNames,
  type ElementNode,
  type MarkupNode,
  type BindingValue,
  type Instance,
  type Variant,
} from '@ui-builder/export-web-shared'
import { templates } from '../generated/templates.ts'

function binding(name: string, expression: string) {
  return ` :${name}="${expression}"`
}

// eslint-disable-next-line no-control-regex -- Escape control characters before emitting a template binding.
const templateStringEscapeCharacters = /['"&<>{}\\\u0000-\u001f\u2028\u2029]/g

// Vue template attributes contain both an HTML attribute and a JavaScript expression.
function bindingLiteral(value: BindingValue) {
  if (typeof value !== 'string') {
    return jsLiteral(value)
  }

  const content = value.replace(
    templateStringEscapeCharacters,
    (character) => '\\u' + character.charCodeAt(0).toString(16).padStart(4, '0'),
  )

  return "'" + content + "'"
}

function kebab(name: string) {
  return name.replace(/[A-Z]/g, (letter) => '-' + letter.toLowerCase())
}

export function componentTag(
  name: string,
  props: Readonly<Record<string, BindingValue>>,
  bindings = '',
) {
  const attributes = Object.entries(props)
    .map(([key, value]) => binding(kebab(key), bindingLiteral(value)))
    .join('')

  return `<${name}${attributes}${bindings} />`
}

function renderAttributes(node: ElementNode, path: string, owner?: Variant) {
  const keys = new Set(Object.keys(node.attrs))

  if (owner) {
    for (const key of owner.bindings.keys()) {
      if (key.startsWith(path + '#')) {
        keys.add(key.slice(path.length + 1))
      }
    }
  }

  const href = node.attrs.href
  const link =
    Object.hasOwn(node.attrs, 'data-page-link') && typeof href === 'string' && href.startsWith('#/')
      ? href
      : undefined

  const activePath = link && owner?.bindings.get(activePathSlot)
  const destination = owner?.bindings.get(path + '#href')
  const active =
    link &&
    activePath &&
    `props.${activePath.name} === ${destination ? `props.${destination.name}` : bindingLiteral(link)}`

  if (active) {
    keys.add('aria-current')
    keys.add('data-current-page')
  }

  return [...keys]
    .sort((left, right) => {
      if (left === right) {
        return 0
      }
      return left < right ? -1 : 1
    })
    .map((key) => {
      if (active && key === 'aria-current') {
        return binding(key, `${active} ? 'page' : undefined`)
      }

      if (active && key === 'data-current-page') {
        return binding(key, `${active} ? '' : undefined`)
      }

      const prop = owner?.bindings.get(path + '#' + key)

      if (prop) {
        return binding(key, `props.${prop.name}${prop.types.has('null') ? ' ?? undefined' : ''}`)
      }

      const value = node.attrs[key]

      if (
        (key === 'src' || key === 'href') &&
        typeof value === 'string' &&
        value.startsWith('./assets/')
      ) {
        return binding(key, bindingLiteral(value))
      }

      return attributes({ [key]: value })
    })
    .join('')
}

export function createVueComponents(
  pages: readonly ElementNode[],
  componentLabel: (id: string) => string,
  textProps?: ReadonlyMap<ElementNode, string>,
) {
  const { components, instances } = analyzeComponents(pages, componentLabel)

  function render(
    roots: readonly ElementNode[],
    componentFolder: string,
    variants: Variant[] = [],
  ) {
    const imports = new Set<string>()
    const explicitProps = new Set<string>()

    function renderCall(instance: Instance, path: string, owner?: Variant) {
      const { variant, values } = instance
      const name = variant.family.name
      imports.add(name)

      const props = [...variant.bindings].map(([key, slot]) => {
        const forwarded = owner?.bindings.get(key === activePathSlot ? key : path + key)
        const value = values.get(key) ?? null

        if (forwarded) {
          return binding(kebab(slot.name), `props.${forwarded.name}`)
        }

        if (value === slot.defaultValue) {
          return ''
        }

        return binding(kebab(slot.name), bindingLiteral(value))
      })
      const layout = variant.index ? binding('variant', String(variant.index)) : ''

      return `<${name}${layout}${props.join('')} />`
    }

    function renderNode(
      node: MarkupNode,
      depth: number,
      path: string,
      tag: string,
      owner?: Variant,
      preformatted = false,
    ): string {
      const indent = '  '.repeat(depth)

      if (typeof node === 'string') {
        const slot = owner?.bindings.get(path + '#' + (textNames[tag] ?? 'text'))

        return indent + (slot ? `{{ props.${slot.name} }}` : escapeText(node))
      }

      const instance = instances.get(node)

      if (instance && !(node === owner?.root && path === '')) {
        return indent + renderCall(instance, path, owner)
      }

      const attrs = renderAttributes(node, path, owner)
      const open = `${indent}<${node.tag}${attrs}`

      if (voidTags.has(node.tag)) {
        return open + ' />'
      }

      const textProp = textProps?.get(node)

      if (textProp) {
        explicitProps.add(textProp)
        return `${open}>{{ props.${textProp} }}</${node.tag}>`
      }

      if (!node.children.length) {
        return `${open}></${node.tag}>`
      }

      if (node.children.length === 1 && typeof node.children[0] === 'string') {
        return `${open}>${renderNode(node.children[0], 0, path + '0.', node.tag, owner)}</${node.tag}>`
      }

      const preserveWhitespace = preformatted || node.tag === 'pre'
      const childDepth = preserveWhitespace ? 0 : depth + 1
      const children = node.children.map((child, index) =>
        renderNode(child, childDepth, path + index + '.', node.tag, owner, preserveWhitespace),
      )

      if (preserveWhitespace) {
        return `${open}>${children.join('')}</${node.tag}>`
      }

      return [open + '>', ...children, `${indent}</${node.tag}>`].join('\n')
    }

    const multiple = variants.length > 1
    const template = roots
      .map((root, index) => {
        if (!multiple) {
          return renderNode(root, 1, '', root.tag, variants[index])
        }

        const directive = index === 0 ? 'v-if' : 'v-else-if'

        return [
          `  <template ${directive}="props.variant === ${index}">`,
          renderNode(root, 2, '', root.tag, variants[index]),
          '  </template>',
        ].join('\n')
      })
      .join('\n')

    const script = [...imports].map(
      (name) => `import ${name} from ${jsLiteral(`${componentFolder}/${name}.vue`)}`,
    )

    const slots = variants.flatMap((variant) => [...variant.bindings.values()])

    if (multiple || slots.length || explicitProps.size) {
      script.push(
        ...(script.length ? [''] : []),
        'const props = withDefaults(defineProps<{',
        ...(multiple ? ['  variant?: number'] : []),
        ...[...explicitProps].map((name) => `  ${name}?: string`),
        ...slots.map(({ name, types }) => `  ${name}?: ${[...types].join(' | ')}`),
        '}>(), {',
        ...(multiple ? ['  variant: 0,'] : []),
        ...slots.map(({ name, defaultValue }) => `  ${name}: ${jsLiteral(defaultValue)},`),
        '})',
      )
    }

    return renderTemplate(templates['component.vue.tpl'], {
      script: script.length
        ? ['<script setup lang="ts">', ...script, '</script>', '', ''].join('\n')
        : '',
      markup: template,
    })
  }

  return {
    renderPage: (node: ElementNode, file: string) =>
      render([node], relativeFile(file, 'src/components')),
    componentReference(this: void, node: ElementNode) {
      const instance = instances.get(node)

      if (!instance) {
        return
      }

      const props = componentOverrides(instance)

      if (instance.variant.index) {
        props.variant = instance.variant.index
      }

      return { component: instance.variant.family.name, props }
    },
    renderComponents: () =>
      [...components.values()].map(({ name, variants }) => {
        const layouts = [...variants.values()]
        const file = `src/components/${name}.vue`

        return [
          file,
          render(
            layouts.map(({ root }) => root),
            relativeFile(file, 'src/components') || '.',
            layouts,
          ),
        ] as const
      }),
  }
}
