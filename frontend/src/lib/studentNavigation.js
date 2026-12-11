export const studentPages = [
  { id: 'overview', label: 'Overview', href: '#dashboard' },
  { id: 'coding', label: 'Coding practice', href: '#dashboard/coding' },
  { id: 'github', label: 'GitHub portfolio', href: '#dashboard/github' },
  { id: 'readiness', label: 'Readiness progress', href: '#dashboard/readiness' },
  { id: 'plan', label: 'Weekly plan', href: '#dashboard/plan' },
  { id: 'history', label: 'Assessment history', href: '#dashboard/history' },
  { id: 'check', label: 'New assessment', href: '#dashboard/check' },
]

export function isStudentRoute(hash) {
  return /^#dashboard(?:\/|$)/.test(hash)
}

export function studentPage(hash) {
  return studentPages.find(page => page.href === hash.replace(/\/+$/, ''))?.id || 'overview'
}
