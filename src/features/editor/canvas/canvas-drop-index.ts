export type CanvasDropFlow = 'vertical' | 'horizontal' | 'grid'

type LayerBounds = Pick<DOMRectReadOnly, 'top' | 'bottom' | 'left' | 'width' | 'height'>
type Pointer = Pick<MouseEvent, 'clientX' | 'clientY'>

function gridDropIndex(bounds: readonly LayerBounds[], { clientX, clientY }: Pointer) {
  if (!bounds.length) {
    return 0
  }

  const nextRowStart = bounds.findIndex((layer) => layer.top > clientY)
  const rowEnd = nextRowStart > 0 ? nextRowStart : bounds.length
  const rowTop = bounds[nextRowStart === 0 ? 0 : rowEnd - 1].top
  const row = bounds.filter((layer) => layer.top === rowTop)

  if (nextRowStart === -1 && row.every((layer) => clientY > layer.bottom)) {
    return bounds.length
  }

  const index = bounds.findIndex(
    (layer) => layer.top === rowTop && clientX < layer.left + layer.width / 2,
  )

  if (index >= 0) {
    return index
  }

  return nextRowStart === 0 ? row.length : rowEnd
}

export function getCanvasDropIndex(
  bounds: readonly LayerBounds[],
  flow: CanvasDropFlow,
  pointer: Pointer,
  firstIndex = 0,
) {
  if (flow === 'grid') {
    return gridDropIndex(bounds, pointer)
  }

  const horizontal = flow === 'horizontal'
  const position = horizontal ? pointer.clientX : pointer.clientY

  const index = bounds.findIndex((layer) => {
    if (!(layer.width > 0 || layer.height > 0)) {
      return false
    }

    const midpoint = horizontal ? layer.left + layer.width / 2 : layer.top + layer.height / 2

    return position < midpoint
  })

  return firstIndex + (index === -1 ? bounds.length : index)
}
