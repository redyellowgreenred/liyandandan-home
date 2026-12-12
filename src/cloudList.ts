export type CloudList = { id: string; name: string }
const digits = /^[1-9]\d{0,19}$/
export function restoreLists(value: unknown): CloudList[] {
  if (!Array.isArray(value)) return []
  return value
    .filter(
      (v) =>
        v &&
        typeof v.id === 'string' &&
        digits.test(v.id) &&
        typeof v.name === 'string',
    )
    .map(({ id, name }) => ({ id, name: name.slice(0, 40) }))
}

// Only keep the numeric playlist ID. Never persist a shared URL or its user parameters.
export function playlistId(input: string) {
  const text = input.trim()
  if (digits.test(text)) return text
  const link = text.match(/https?:\/\/[^\s，。！？、）》】」]+/i)?.[0]
  if (!link) return ''
  try {
    const url = new URL(link)
    if (
      !['music.163.com', 'y.music.163.com', 'm.music.163.com'].includes(
        url.hostname,
      ) ||
      url.username ||
      url.password ||
      url.port
    )
      return ''
    const route = url.hash.startsWith('#/')
      ? new URL(url.hash.slice(1), url.origin)
      : url
    if (
      route.origin !== url.origin ||
      !/^\/(?:m\/)?playlist\/?$/.test(route.pathname)
    )
      return ''
    const id = route.searchParams.get('id') || ''
    return digits.test(id) ? id : ''
  } catch {
    return ''
  }
}
