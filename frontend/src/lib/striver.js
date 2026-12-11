export function striverUsername(input) {
  const value = input.trim()
  if (/^[A-Za-z0-9_-]{3,40}$/.test(value)) return value
  try {
    const url = new URL(/^https?:\/\//i.test(value) ? value : `https://${value}`)
    const match = url.pathname.match(/^\/profile\/([A-Za-z0-9_-]{3,40})\/?$/)
    if (url.protocol === 'https:' && url.hostname === 'takeuforward.org' && match) return match[1]
  } catch { /* Invalid URLs get the same message as invalid IDs. */ }
  throw new Error('Enter a Striver ID or takeuforward.org/profile link')
}

export function githubUsername(input) {
  const value = input.trim()
  if (/^[A-Za-z0-9](?:[A-Za-z0-9-]{0,37}[A-Za-z0-9])?$/.test(value)) return value
  try {
    const url = new URL(/^https?:\/\//i.test(value) ? value : `https://${value}`)
    const match = url.pathname.match(/^\/([A-Za-z0-9](?:[A-Za-z0-9-]{0,37}[A-Za-z0-9])?)\/?$/)
    if (url.protocol === 'https:' && url.hostname === 'github.com' && match && !url.search && !url.hash) return match[1]
  } catch { /* Invalid URLs get the same message as invalid usernames. */ }
  throw new Error('Enter a GitHub username or github.com profile link')
}
