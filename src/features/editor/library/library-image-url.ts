export function libraryImageUrl(source: string) {
  if (source.startsWith('/library/')) {
    return import.meta.env.BASE_URL + source.slice(1)
  }

  return source
}
