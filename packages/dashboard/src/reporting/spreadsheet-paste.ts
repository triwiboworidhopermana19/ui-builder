const carriageReturnLineEndings = /\r\n?/g

function readQuotedPrefix(text: string, start: number) {
  let closingQuote = text.indexOf('"', start)

  while (closingQuote !== -1 && text[closingQuote + 1] === '"') {
    closingQuote = text.indexOf('"', closingQuote + 2)
  }

  // Clipboard text may end before the closing quote.
  const end = closingQuote === -1 ? text.length : closingQuote

  return {
    value: text.slice(start, end).replaceAll('""', '"'),
    next: Math.min(end + 1, text.length),
  }
}

export function parseSpreadsheetPaste(source: string): string[][] {
  const text = source.replace(carriageReturnLineEndings, '\n')
  const cellBoundary = /[\t\n]/g

  const rows: string[][] = []
  let cellStart = 0

  while (cellStart < text.length) {
    const row: string[] = []
    let boundary: number

    do {
      const quoted = text[cellStart] === '"' ? readQuotedPrefix(text, cellStart + 1) : undefined
      const unquotedStart = quoted?.next ?? cellStart

      cellBoundary.lastIndex = unquotedStart
      boundary = cellBoundary.exec(text)?.index ?? text.length

      row.push((quoted?.value ?? '') + text.slice(unquotedStart, boundary))

      cellStart = boundary + 1
    } while (text[boundary] === '\t')

    rows.push(row)
  }

  return rows
}
