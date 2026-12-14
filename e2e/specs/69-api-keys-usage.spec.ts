import { randomUUID } from 'node:crypto'
import { test, expect } from '@playwright/test'
import { apiFetch, trackPageErrors } from '../helpers'
import { loginFirstE2EUser } from '../helpers-sitegu-fixture'

test('creates, quotas, and revokes an API key through Studio UI', async ({ page }) => {
  const slug = `api-keys-${randomUUID().replaceAll('-', '').slice(0, 20)}`
  const name = 'P69 UI key'
  let siteCreated = false, sessionOpen = false, keyId = '', revokedViaUi = false
  const pageErrors = trackPageErrors(page), consoleErrors: string[] = []
  page.on('console', message => { if (message.type() === 'error') consoleErrors.push(message.text()) })
  try {
    const site = await apiFetch('/api/v1/admin/sites', { method: 'POST', body: JSON.stringify({ slug, name: 'API Keys E2E' }) })
    siteCreated = site.status() === 201
    expect(site.status()).toBe(201)
    sessionOpen = true; await loginFirstE2EUser(page)
    await page.goto(`/studio/${slug}/api-keys`)
    await expect(page.getByRole('heading', { name: 'Clés API' })).toBeVisible()
    await page.getByRole('textbox', { name: 'Nom de la clé API' }).fill(name)
    const readScope = page.getByRole('checkbox', { name: /content:read/ })
    await readScope.click(); await expect(readScope).toHaveAttribute('aria-checked', 'true')
    await page.getByRole('button', { name: 'Créer une clé' }).click()
    await expect(page.getByText('Clé API créée.')).toBeVisible()
    const secretLine = page.getByText(/^Secret disponible une seule fois : rsk_[a-f0-9]+$/)
    await expect(secretLine).toBeVisible()
    const secret = (await secretLine.textContent())?.split(': ').at(-1) ?? ''
    expect(secret.startsWith('rsk_')).toBe(true)

    const listed = await apiFetch(`/api/v1/admin/sites/${slug}/api-keys`)
    expect(listed.ok).toBe(true)
    const payload = await listed.json() as { items: { id: string; name: string; keyPrefix: string; revoked: boolean }[] }
    const created = payload.items.find(item => item.name === name)
    expect(created).toBeTruthy(); expect(created?.revoked).toBe(false)
    keyId = created?.id ?? ''
    expect(created?.keyPrefix).toBe(secret.slice(0, 8))
    await expect(page.getByText(`${name} · ${created?.keyPrefix}`)).toBeVisible()
    await expect(page.getByText(/^Utilisation mensuelle \(\d{4}-\d{2}\) : \d+ requêtes$/)).toBeVisible()
    await expect(page.getByText('Quota par minute : Sans limite')).toBeVisible()

    await page.getByRole('textbox', { name: `Quota par minute ${name}` }).fill('180')
    await page.getByRole('button', { name: 'Enregistrer le quota' }).click()
    await expect(page.getByText(`Quota mis à jour pour ${name}.`)).toBeVisible()
    await expect(page.getByText('Quota par minute : 180 requêtes/min')).toBeVisible()

    await page.getByRole('button', { name: 'Révoquer la clé' }).click()
    await expect(page.getByText('Clé API révoquée.')).toBeVisible()
    revokedViaUi = true
    await expect(page.getByText('Clés actives')).toHaveCount(0)
    await expect(page.getByText(`${name} · ${created?.keyPrefix} · Révoquée`)).toBeVisible()
    await expect(page.getByRole('button', { name: 'Révoquer la clé' })).toHaveCount(0)

    await page.reload()
    await expect(page.getByText(`${name} · ${created?.keyPrefix} · Révoquée`)).toBeVisible()
    await expect(page.getByText(/^Secret disponible une seule fois\s*:/)).toHaveCount(0)
    expect(pageErrors).toEqual([]); expect(consoleErrors).toEqual([])
    const logoutStatus = await page.evaluate(async () => (await fetch('/api/v1/auth/logout', { method: 'POST', credentials: 'include' })).status)
    expect(logoutStatus).toBe(200); sessionOpen = false
  } finally {
    if (sessionOpen && page.url().startsWith('http')) await page.evaluate(async () => { await fetch('/api/v1/auth/logout', { method: 'POST', credentials: 'include' }) }).catch(() => undefined)
    if (siteCreated && !revokedViaUi) {
      if (!keyId) {
        const remaining = await apiFetch(`/api/v1/admin/sites/${slug}/api-keys`)
        if (remaining.ok) {
          const payload = await remaining.json() as { items: { id: string; name: string }[] }
          keyId = payload.items.find(item => item.name === name)?.id ?? ''
        }
      }
      if (keyId) {
        const keyCleanup = await apiFetch(`/api/v1/admin/sites/${slug}/api-keys/${keyId}`, { method: 'DELETE' })
        if (!keyCleanup.ok && keyCleanup.status() !== 404) throw new Error(`API key cleanup failed: ${keyCleanup.status()}`)
      }
    }
    if (siteCreated) {
      const cleanup = await apiFetch(`/api/v1/admin/sites/${slug}`, { method: 'DELETE' })
      if (!cleanup.ok && cleanup.status() !== 404) throw new Error(`Site cleanup failed: ${cleanup.status()}`)
      const missing = await apiFetch(`/api/v1/admin/sites/${slug}`)
      if (missing.status() !== 404) throw new Error(`Temporary site still exists: ${missing.status()}`)
    }
  }
})
