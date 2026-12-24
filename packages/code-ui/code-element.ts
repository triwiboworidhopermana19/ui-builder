export type CodeElement<Markup> = (
  tag: string,
  attributes: Record<string, string | boolean | undefined>,
  ...children: (Markup | string | undefined)[]
) => Markup
