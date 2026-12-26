import type { BlockTemplateNode, LayoutNode } from '@ui-builder/core/layout'
import type { LayerStyle } from '@ui-builder/core/layerStyle'
import type { BuilderPage } from '@ui-builder/project-preset'
import type { BlockProps } from '@ui-builder/project-preset/componentDefinitions'
import { blockTemplates, createBlockNode } from '@ui-builder/project-preset/library'

type Section = Extract<BlockTemplateNode, { type: 'container' }>
type BlockKey = keyof typeof blockTemplates

export const surfaceWidth = 'width: 100%; max-width: 72rem; margin-inline: auto'

export function frame(css = '', mobileCss = ''): LayerStyle {
  return {
    base: { customCss: `${surfaceWidth}; ${css}` },
    mobile: { customCss: `${surfaceWidth}; ${css}; ${mobileCss}` },
  }
}

export function group(
  name: string,
  children: BlockTemplateNode[],
  props: Partial<Section['props']> = {},
  style?: LayerStyle,
): Section {
  return {
    name,
    type: 'container',
    props: { text: '', padding: 0, gap: 12, ...props },
    children,
    style,
  }
}

export function heading(
  text: string,
  level: 'h1' | 'h2' | 'h3',
  style?: LayerStyle,
): BlockTemplateNode {
  return { name: text, type: 'heading', props: { text, headingLevel: level }, style }
}

export function paragraph(text: string, style?: LayerStyle): BlockTemplateNode {
  return { name: 'Copy', type: 'text', props: { text }, style }
}

export function picture(
  name: string,
  source: string,
  alt: string,
  ratio: BlockProps['imageRatio'],
  style?: LayerStyle,
): BlockTemplateNode {
  return {
    name,
    type: 'image',
    props: { text: alt, imageSource: source, imageFit: 'cover', imageRatio: ratio },
    style,
  }
}

export function sectionLink(
  text: string,
  target: string,
  style?: LayerStyle,
  variant: BlockProps['buttonStyle'] = 'primary',
): BlockTemplateNode {
  return {
    name: text,
    type: 'button',
    props: { text, buttonStyle: variant, action: { kind: 'section', target } },
    style,
  }
}

export function block(key: BlockKey, copy: Readonly<Record<string, Partial<BlockProps>>> = {}) {
  function applyCopy(node: BlockTemplateNode): BlockTemplateNode {
    const props = Object.hasOwn(copy, node.name)
      ? { ...node.props, ...copy[node.name] }
      : node.props
    return node.type === 'container'
      ? { ...node, props, children: node.children.map(applyCopy) }
      : { ...node, props }
  }

  return applyCopy(blockTemplates[key].root)
}

export function styleBlock(
  node: BlockTemplateNode,
  props: Omit<Section['props'], 'text'>,
  style?: LayerStyle,
): BlockTemplateNode {
  if (node.type !== 'container') {
    throw new Error(`Expected a container for ${node.name}`)
  }

  return { ...node, props: { ...node.props, ...props }, style: style ?? node.style }
}

export function page(
  id: string,
  name: string,
  sections: readonly BlockTemplateNode[],
): BuilderPage {
  const nodes = sections.map((section): LayoutNode => {
    const node = createBlockNode(section, () => crypto.randomUUID())
    if (!node) {
      throw new Error(`Invalid template section: ${section.name}`)
    }

    return node
  })

  return { version: 1, id, name, slug: id, nodes }
}
