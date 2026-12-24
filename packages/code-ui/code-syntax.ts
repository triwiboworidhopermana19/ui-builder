import { refractor } from 'refractor/core'
import bash from 'refractor/bash'
import css from 'refractor/css'
import javascript from 'refractor/javascript'
import json from 'refractor/json'
import markup from 'refractor/markup'
import typescript from 'refractor/typescript'

for (const grammar of [markup, css, javascript, typescript, json, bash]) {
  refractor.register(grammar)
}

export const codeLanguages = [
  { value: 'plain', label: 'Plain text' },
  { value: 'typescript', label: 'TypeScript' },
  { value: 'javascript', label: 'JavaScript' },
  { value: 'markup', label: 'HTML / Vue' },
  { value: 'css', label: 'CSS' },
  { value: 'json', label: 'JSON' },
  { value: 'bash', label: 'Shell' },
] as const

type CodeLanguage = (typeof codeLanguages)[number]['value']
type TokenNode = ReturnType<typeof refractor.highlight>['children'][number]
type CodeText = { text: string; className: string }

export function findCodeLanguage(value: unknown) {
  return codeLanguages.find((language) => language.value === value) ?? codeLanguages[0]
}

function appendText(lines: CodeText[][], text: string, className: string) {
  for (const [index, part] of text.split('\n').entries()) {
    if (index > 0) {
      lines.push([])
    }

    if (part) {
      lines[lines.length - 1].push({ text: part, className })
    }
  }
}

function appendTokens(lines: CodeText[][], nodes: readonly TokenNode[], inherited = '') {
  for (const node of nodes) {
    if (node.type === 'text') {
      appendText(lines, node.value, inherited)
    } else if (node.type === 'element') {
      const classes = node.properties.className
      const className = Array.isArray(classes) ? classes.join(' ') : inherited

      appendTokens(lines, node.children, className)
    }
  }
}

export function codeLines(source: string, language: CodeLanguage) {
  const lines: CodeText[][] = [[]]

  if (language === 'plain') {
    appendText(lines, source, '')
  } else {
    appendTokens(lines, refractor.highlight(source, language).children)
  }

  return lines
}
