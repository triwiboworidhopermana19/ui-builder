export const maxCustomCssLength = 5000

const allowedFunctions = new Set([
  'abs',
  'acos',
  'asin',
  'atan',
  'atan2',
  'calc',
  'clamp',
  'cos',
  'exp',
  'hypot',
  'log',
  'max',
  'min',
  'mod',
  'pow',
  'rem',
  'round',
  'sign',
  'sin',
  'sqrt',
  'tan',
  'var',
  'env',
  'rgb',
  'rgba',
  'hsl',
  'hsla',
  'hwb',
  'lab',
  'lch',
  'oklab',
  'oklch',
  'color',
  'color-mix',
  'light-dark',
  'linear-gradient',
  'radial-gradient',
  'conic-gradient',
  'repeating-linear-gradient',
  'repeating-radial-gradient',
  'repeating-conic-gradient',
  'blur',
  'brightness',
  'contrast',
  'drop-shadow',
  'grayscale',
  'hue-rotate',
  'invert',
  'opacity',
  'saturate',
  'sepia',
  'matrix',
  'matrix3d',
  'perspective',
  'rotate',
  'rotate3d',
  'rotatex',
  'rotatey',
  'rotatez',
  'scale',
  'scale3d',
  'scalex',
  'scaley',
  'scalez',
  'skew',
  'skewx',
  'skewy',
  'translate',
  'translate3d',
  'translatex',
  'translatey',
  'translatez',
  'repeat',
  'minmax',
  'fit-content',
  'circle',
  'ellipse',
  'inset',
  'polygon',
  'path',
  'cubic-bezier',
  'steps',
])

const cssValueWordPattern = /([\w-]+)(\s*\()?/g
const leadingNonLetters = /^[\d_-]+/

function findUnavailableFunction(value: string) {
  // Consume each word so the matcher never retries from the middle of a word.
  for (const [, word, openingParen] of value.matchAll(cssValueWordPattern)) {
    if (!openingParen) {
      continue
    }

    const name = word.replace(leadingNonLetters, '')
    if (name && !allowedFunctions.has(name.toLowerCase())) {
      return name
    }
  }
}

export function parseCustomCss(source: string) {
  if (source.length > maxCustomCssLength) {
    return { error: 'Use 5,000 characters or fewer.' }
  }

  // Only declarations reach the layer's inline style. Functions that fetch resources are excluded.
  const css = source.replace(/\/\*[\s\S]*?\*\//g, '')

  if (/[{}@<>\\]|\/\*|\*\//.test(css)) {
    return { error: 'Enter declarations without selectors, at-rules, or escape sequences.' }
  }

  const entries: [string, string][] = []

  for (const line of css.split(';')) {
    if (!line.trim()) {
      continue
    }

    const colon = line.indexOf(':')
    const property = line.slice(0, colon).trim()
    const value = line.slice(colon + 1).trim()

    if (colon < 0 || !/^(?:--)?[a-z][a-z\d-]*$/i.test(property) || !value) {
      return { error: 'Use property: value; for each declaration.' }
    }

    const unavailableFunction = findUnavailableFunction(value)
    if (unavailableFunction) {
      return { error: `The ${unavailableFunction}() function is unavailable in layer CSS.` }
    }

    entries.push([property.startsWith('--') ? property : property.toLowerCase(), value])
  }

  return { entries }
}
