export function striverUsername(input) {
  const value = input.trim()
  if (/^[A-Za-z0-9_-]{3,40}$/.test(value)) return value
  try {
    const url = new URL(value)
    const match = url.pathname.match(/^\/profile\/([A-Za-z0-9_-]{3,40})\/?$/)
    if (url.protocol === 'https:' && url.hostname === 'takeuforward.org' && match) return match[1]
  } catch { /* Invalid URLs get the same message as invalid IDs. */ }
  throw new Error('Enter a Striver ID or takeuforward.org/profile link')
}
