import { randomUUID } from 'node:crypto'
import { expect, test } from '@playwright/test'
import { API, apiFetch, trackPageErrors } from '../helpers'
import { loginFirstE2EUser } from '../helpers-sitegu-fixture'

type SeoRedirect = { id: string; sourcePath: string; targetPath: string; statusCode: number }
type CmsRedirect = { id: string; sourcePath: string; targetUrl: string; statusCode: number; active: boolean }
const slug = (prefix: string) => `${prefix}-${randomUUID().replaceAll('-', '')}`
async function createSite(siteSlug: string) { const r = await apiFetch('/api/v1/admin/sites', { method: 'POST', body: JSON.stringify({ slug: siteSlug, name: siteSlug }) }); expect(r.status()).toBe(201); return await r.json() as { id: string } }
async function seoList(siteSlug: string) { const r = await apiFetch(`/api/v1/admin/sites/${siteSlug}/redirects`); expect(r.status()).toBe(200); return (await r.json() as { items: SeoRedirect[] }).items }
async function scopedRequest(token: string, path: string, method: string, body?: unknown) { return fetch(`${API}${path}`, { method, headers: { authorization: `Bearer ${token}`, 'content-type': 'application/json' }, body: body === undefined ? undefined : JSON.stringify(body) }) }

test.setTimeout(180_000)
test('SEO redirect mutations respect tenant ownership', async () => {
  const siteA = slug('p64-a'), siteB = slug('p64-b'), sites: string[] = [], seoIds: string[] = []
  let tokenId: string | undefined, scopedToken: string | undefined
  try {
    const a = await createSite(siteA); sites.push(siteA)
    await createSite(siteB); sites.push(siteB)
    const tokenResponse = await apiFetch('/api/v1/admin/tokens', { method: 'POST', body: JSON.stringify({ name: 'P64 scoped redirect isolation', scopes: ['site:write'], allowedSiteIds: [a.id] }) })
    expect(tokenResponse.status()).toBe(201)
    const token = await tokenResponse.json() as { id: string; token: string }; tokenId = token.id; scopedToken = token.token
    const add = async (sourcePath: string, targetPath: string) => { const r = await apiFetch(`/api/v1/admin/sites/${siteB}/redirects`, { method: 'POST', body: JSON.stringify({ sourcePath, targetPath, statusCode: 301 }) }); expect(r.status()).toBe(201); const item = await r.json() as SeoRedirect; seoIds.push(item.id); return item }
    const patchRule = await add('/p64-patch', '/p64-original'), deleteRule = await add('/p64-delete', '/p64-delete-original')
    expect((await seoList(siteB)).map(x => x.id)).toEqual(expect.arrayContaining(seoIds))
    const patch = await scopedRequest(scopedToken!, `/api/v1/admin/sites/${siteA}/redirects/${patchRule.id}`, 'PATCH', { targetPath: '/p64-stolen', statusCode: 302 })
    const afterPatch = await seoList(siteB)
    const deletion = await scopedRequest(scopedToken!, `/api/v1/admin/sites/${siteA}/redirects/${deleteRule.id}`, 'DELETE')
    const afterDelete = await seoList(siteB)
    await test.info().attach('cross-tenant-seo-result.json', { body: JSON.stringify({ patchStatus: patch.status, patchRow: afterPatch.find(x => x.id === patchRule.id), deleteStatus: deletion.status, deleteRowStillPresent: afterDelete.some(x => x.id === deleteRule.id) }, null, 2), contentType: 'application/json' })
    expect.soft(patch.status).toBe(404)
    expect.soft(afterPatch.find(x => x.id === patchRule.id)?.targetPath).toBe('/p64-original')
    expect.soft(deletion.status).toBe(404)
    expect.soft(afterDelete.some(x => x.id === deleteRule.id)).toBe(true)
  } finally {
    if (tokenId) expect((await apiFetch(`/api/v1/admin/tokens/${tokenId}`, { method: 'DELETE' })).status()).toBe(200)
    for (const id of seoIds) await apiFetch(`/api/v1/admin/sites/${siteB}/redirects/${id}`, { method: 'DELETE' })
    if (sites.includes(siteB)) expect(await seoList(siteB)).toEqual([])
    for (const site of sites.reverse()) expect([200, 404]).toContain((await apiFetch(`/api/v1/admin/sites/${site}`, { method: 'DELETE' })).status())
  }
})

test('CMS redirect manager creates a rule and public resolver redirects', async ({ page }) => {
  const site = slug('p64-cms-redirect'), errors = trackPageErrors(page), consoleErrors: string[] = []
  let siteCreated = false, cmsRedirectId: string | undefined
  page.on('console', message => { if (message.type() === 'error') consoleErrors.push(message.text()) })
  try {
    await createSite(site); siteCreated = true
    await loginFirstE2EUser(page)
    await page.goto(`/studio/${site}/dashboard`); await page.getByRole('button', { name: 'Search Studio features' }).click()
    const launcher = page.getByRole('dialog', { name: 'Search Studio features' }); await expect(launcher).toBeVisible()
    await launcher.getByRole('textbox', { name: 'Search Studio features' }).fill('Redirections')
    await launcher.getByRole('button', { name: 'Redirections · Studio', exact: true }).click()
    await expect(page).toHaveURL(url => url.pathname === `/studio/${site}/redirects`)
    await page.getByPlaceholder('Chemin source').fill('/p64-old')
    await page.getByPlaceholder('URL de destination').fill('https://example.test/p64-new')
    await page.getByRole('button', { name: 'Créer une redirection', exact: true }).click()
    await expect(page.getByText('/p64-old → https://example.test/p64-new · 301 (supprimer)', { exact: true })).toBeVisible()
    const listing = await apiFetch(`/api/v1/admin/sites/${site}/cms-redirects`); expect(listing.status()).toBe(200)
    const rows = (await listing.json() as { items: CmsRedirect[] }).items, row = rows.find(x => x.sourcePath === '/p64-old')
    cmsRedirectId = row?.id; expect(row).toMatchObject({ targetUrl: 'https://example.test/p64-new', statusCode: 301, active: true })
    const resolved = await fetch(`${API}/api/v1/render/${site}/resolve-redirect?path=%2Fp64-old`, { redirect: 'manual' })
    expect(resolved.status).toBe(301); expect(resolved.headers.get('location')).toBe('https://example.test/p64-new')
    expect(errors).toEqual([]); expect(consoleErrors).toEqual([])
  } finally {
    if (cmsRedirectId) expect((await apiFetch(`/api/v1/admin/sites/${site}/cms-redirects/${cmsRedirectId}`, { method: 'DELETE' })).status()).toBe(200)
    if (siteCreated) { const remaining = await apiFetch(`/api/v1/admin/sites/${site}/cms-redirects`); expect(remaining.status()).toBe(200); expect((await remaining.json() as { items: CmsRedirect[] }).items).toEqual([]) }
    if (siteCreated) expect((await apiFetch(`/api/v1/admin/sites/${site}`, { method: 'DELETE' })).status()).toBe(200)
  }
})
