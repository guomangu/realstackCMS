import type { Page } from '@playwright/test'

type Count = { count: number }
type ConsoleCount = Count & { category: string; pathname: string; http401: number }
function safeName(name: string) { return /^[A-Za-z][A-Za-z0-9._-]{0,39}$/.test(name) ? name : 'OtherError' }
function errorSource(stack?: string) {
  const frame = stack?.split('\n').slice(1).map(line => line.trim()).find(line => /:\d+:\d+\)?$/.test(line))
  const match = frame?.match(/(?:\(|\s)([^()\s]+):(\d+):\d+\)?$/)
  if (!match) return 'unknown:0'
  try {
    const url = new URL(match[1], 'http://localhost'), basename = url.pathname.split('/').pop() ?? 'unknown'
    return `${/^[A-Za-z0-9._-]+$/.test(basename) ? basename : 'unknown'}:${match[2]}`
  } catch { return 'unknown:0' }
}
function pathOnly(value: string) { try { return new URL(value).pathname || '/' } catch { return '/' } }
function isFollowingPath(path: string) { return /^\/api\/v1\/public\/[^/]+\/social\/following\/post$/.test(path) }
function category(text: string): string {
  if (/net::|network|fetch|socket|connection/i.test(text)) return 'network'
  if (/\bhttp\b|\b[45]\d\d\b|status code/i.test(text)) return 'http'
  if (/error|exception|undefined|cannot read|not a function/i.test(text)) return 'js'
  return 'other'
}
export function observeRuntimeErrors(pages: Page[]) {
  const pageErrors = new Map<string, Count>(), consoleErrors = new Map<string, ConsoleCount>(), following401 = new Map<string, number>()
  for (const page of pages) {
    page.on('pageerror', error => {
      const key = `${safeName(error.name)}@${errorSource(error.stack)}`
      pageErrors.set(key, { count: (pageErrors.get(key)?.count ?? 0) + 1 })
    })
    page.on('response', response => {
      const path = pathOnly(response.url())
      if (response.status() === 401 && isFollowingPath(path)) following401.set(path, (following401.get(path) ?? 0) + 1)
    })
    page.on('console', message => {
      if (message.type() !== 'error') return
      const type = category(message.text()), pathname = pathOnly(message.location().url), key = `${type}@${pathname}`
      const previous = consoleErrors.get(key)
      consoleErrors.set(key, { category: type, pathname, count: (previous?.count ?? 0) + 1, http401: (previous?.http401 ?? 0) + (type === 'http' && /\b401\b/.test(message.text()) ? 1 : 0) })
    })
  }
  const total = (rows: Map<string, Count>) => [...rows.values()].reduce((sum, item) => sum + item.count, 0)
  const matched401 = () => [...following401].map(([path, count]) => Math.min(count, consoleErrors.get(`http@${path}`)?.http401 ?? 0)).reduce((sum, value) => sum + value, 0)
  const unexpected = () => [...consoleErrors].map(([key, item]) => ({ key, count: item.count - Math.min(item.http401, following401.get(item.pathname) ?? 0) })).filter(item => item.count > 0)
  return {
    pageErrorCount: () => total(pageErrors), unexpectedConsoleErrorCount: () => total(consoleErrors) - matched401(), expectedHttp401Count: matched401,
    report: () => {
      if (pageErrors.size) console.info(`P53 pageerror metadata=${JSON.stringify([...pageErrors].map(([key, value]) => ({ key, ...value })))}`)
      if (matched401()) console.info(`P53 expected HTTP 401 metadata=${JSON.stringify([...following401].filter(([path]) => isFollowingPath(path)).map(([route, count]) => ({ route, status: 401, count: Math.min(count, consoleErrors.get(`http@${route}`)?.http401 ?? 0) })).filter(row => row.count > 0))}`)
      if (unexpected().length) console.info(`P53 unexpected console.error metadata=${JSON.stringify(unexpected())}`)
    },
  }
}
