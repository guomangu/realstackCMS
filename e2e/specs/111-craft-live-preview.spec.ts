import { test, expect } from '@playwright/test'
import { basename } from 'node:path'
import { createCraftDocument, createCraftEntity, withCraftSite } from '../helpers-craft-fixture'
import { loginFirstE2EUser } from '../helpers-sitegu-fixture'

test('Craft split preview reflects the selected target, device, and edited draft', async ({ page }) => {
  const slug = `craft-preview-${Date.now().toString(36)}`, docSlug = `preview-${Date.now().toString(36)}`
  const pageErrors: { name: string; script: string; line: number }[] = [], consoleErrors: { category: string; path: string }[] = []
  const realtime: { event: string; resourceType: string; status?: number; errorCode?: string; path: string }[] = []
  const isPreviewFeed = (url: string) => { try { return new URL(url).pathname === '/api/v1/realtime/preview' } catch { return false } }
  const resourceType = (type: string) => ['eventsource', 'websocket', 'fetch', 'xhr'].includes(type) ? type : 'other'
  page.on('response', response => {
    if (isPreviewFeed(response.url())) realtime.push({ event: 'response', resourceType: resourceType(response.request().resourceType()), status: response.status(), path: '/api/v1/realtime/preview' })
  })
  page.on('requestfailed', request => {
    if (!isPreviewFeed(request.url())) return
    const code = request.failure()?.errorText.match(/ERR_[A-Z0-9_]+/)?.[0] ?? 'unknown'
    realtime.push({ event: 'requestfailed', resourceType: resourceType(request.resourceType()), errorCode: code, path: '/api/v1/realtime/preview' })
  })
  page.on('pageerror', error => {
    const frame = error.stack?.split('\n').find(value => /(?:https?:\/\/|file:\/\/).+:\d+:\d+/.test(value)) ?? ''
    const match = frame.match(/((?:https?:\/\/|file:\/\/).+):(\d+):(\d+)/)
    let script = 'unknown'
    try {
      const file = match ? basename(new URL(match[1]).pathname) : 'unknown'
      script = /^[A-Za-z0-9._-]{1,80}$/.test(file) ? file : '<script>'
    } catch { script = 'unknown' }
    const name = ['Error', 'TypeError', 'ReferenceError', 'SyntaxError', 'RangeError', 'URIError', 'EvalError', 'AggregateError'].includes(error.name) ? error.name : 'OtherError'
    pageErrors.push({ name, script, line: Number(match?.[2] ?? 0) })
  })
  page.on('console', message => {
    if (message.type() !== 'error') return
    const text = message.text(), location = message.location()
    const category = /net::ERR|failed to fetch|networkerror|load failed/i.test(text) ? 'network' : /\bHTTP\s*[45]\d\d|status code [45]\d\d|server error/i.test(text) ? 'http' : /TypeError|ReferenceError|SyntaxError|Uncaught/i.test(text) ? 'js' : 'other'
    let path = 'unknown'
    try { path = new URL(location.url).pathname.replace(/\/craft-[^/]+/g, '/<site>') } catch { path = 'unknown' }
    consoleErrors.push({ category, path })
  })
  await withCraftSite(slug, 'Craft Preview E2E', async () => {
    await createCraftEntity(slug, 'article', 'Articles', 'Article', 'Articles', [{ name: 'title', label: 'Title', fieldType: 'string' }])
    await createCraftDocument(slug, 'article', docSlug, { title: 'Seed preview title' })
    await loginFirstE2EUser(page)
    await page.goto(`/studio/${slug}/content/article`)
    await page.getByRole('button', { name: `Ouvrir ${docSlug}`, exact: true }).click()
    await page.getByRole('button', { name: 'Activer l’aperçu fractionné', exact: true }).click()
    const previewText = (target: string, device: string) => page.getByText(`${target} · ${device}`, { exact: true })
    await expect(previewText('Page dédiée', 'Desktop')).toBeVisible()
    for (const target of ['Carte', 'Résultats', 'Page dédiée']) {
      await page.getByRole('button', { name: target, exact: true }).click()
      await expect(previewText(target, 'Desktop')).toBeVisible()
    }
    for (const device of ['Tablette', 'Mobile', 'Desktop']) {
      await page.getByRole('button', { name: device, exact: true }).click()
      await expect(previewText('Page dédiée', device)).toBeVisible()
    }
    await page.getByLabel('Title', { exact: true }).fill('Draft preview updated')
    await expect(page.getByText('{"title":"Draft preview updated"}', { exact: true })).toBeVisible()
    console.log(`P48_111_DIAG page=${JSON.stringify(pageErrors)} console=${JSON.stringify(consoleErrors)} realtime=${JSON.stringify(realtime)}`)
    expect(pageErrors.length, 'pageerror_count').toBe(0); expect(consoleErrors.length, 'console_error_count').toBe(0)
  })
})
