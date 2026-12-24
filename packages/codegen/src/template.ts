const templateFieldPattern = /\{\{([a-zA-Z][a-zA-Z0-9]*)\}\}/g

export function renderTemplate(template: string, fields: Readonly<Record<string, string>>) {
  return template.replace(templateFieldPattern, (_, name: string) => {
    if (!Object.hasOwn(fields, name)) {
      throw new Error(`Missing export template field: ${name}`)
    }

    return fields[name]
  })
}
