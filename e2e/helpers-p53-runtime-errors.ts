import type { Page } from '@playwright/test'

type Count = { count: number }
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
function category(text: string): string {
  if (/net::|network|fetch|socket|connection/i.test(text)) return 'network'
  if (/\bhttp\b|\b[45]\d\d\b|status code/i.test(text)) return 'http'
  if (/error|exception|undefined|cannot read|not a function/i.test(text)) return 'js'
  return 'other'
}
export function observeRuntimeErrors(pages: Page[]) {
  const pageErrors = new Map<string, Count>(), consoleErrors = new Map<string, Count>()
  for (const page of pages) {
    page.on('pageerror', error => {
      const key = `${safeName(error.name)}@${errorSource(error.stack)}`
      pageErrors.set(key, { count: (pageErrors.get(key)?.count ?? 0) + 1 })
    })
    page.on('console', message => {
      if (message.type() !== 'error') return
      const key = `${category(message.text())}@${pathOnly(message.location().url)}`
      consoleErrors.set(key, { count: (consoleErrors.get(key)?.count ?? 0) + 1 })
    })
  }
  const total = (rows: Map<string, Count>) => [...rows.values()].reduce((sum, item) => sum + item.count, 0)
  return {
    pageErrorCount: () => total(pageErrors), consoleErrorCount: () => total(consoleErrors),
    report: () => {
      if (pageErrors.size) console.info(`P53 pageerror metadata=${JSON.stringify([...pageErrors].map(([key, value]) => ({ key, ...value })))}`)
      if (consoleErrors.size) console.info(`P53 console.error metadata=${JSON.stringify([...consoleErrors].map(([key, value]) => ({ key, ...value })))}`)
    },
  }
}
