export function urlSlug(name: string) {
  return name
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[^a-z0-9\s-]/g, '')
    .trim()
    .replace(/[\s-]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 80)
    .replace(/-$/, '')
}

export function availableUrlSlug(name: string, used: ReadonlySet<string>, fallback: string) {
  const base = urlSlug(name) || fallback
  let slug = base

  for (let number = 2; used.has(slug); number++) {
    const suffix = `-${number}`
    slug = `${base.slice(0, 80 - suffix.length).replace(/-$/, '')}${suffix}`
  }

  return slug
}
