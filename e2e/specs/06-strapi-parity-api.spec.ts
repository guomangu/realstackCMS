import { test, expect } from '@playwright/test'
import { API, TOKEN, apiFetch } from '../helpers'

const send = (p: string, method: string, body?: unknown) => apiFetch(p, { method, ...(body !== undefined ? { body: JSON.stringify(body) } : {}) })
test('Strapi parity API and SSR lifecycle', async ({ request }) => {
  const slug = `parity-${Date.now().toString(36)}`, admin = `/api/v1/admin/sites/${slug}`, cms = `/api/v1/cms/${slug}`
  expect((await send('/api/v1/admin/sites', 'POST', { slug, name: slug })).status()).toBe(201)
  const grp = await (await send(`${admin}/entity-groups`, 'POST', { name: 'Content' })).json() as { id: string }
  expect((await send(`${admin}/entity-groups`, 'GET')).ok).toBeTruthy()
  expect((await send(`${admin}/entity-types`, 'POST', { uid: 'article', displayName: 'Article', singularName: 'article', pluralName: 'articles', groupId: grp.id, fields: [{ name: 'title', label: 'Titre', fieldType: 'string', required: true }] })).status()).toBe(201)
  expect((await send(`${admin}/entity-types`, 'POST', { uid: 'hero', displayName: 'Hero', singularName: 'hero', pluralName: 'hero', kind: 'single', fields: [{ name: 'headline', label: 'Titre', fieldType: 'string' }] })).status()).toBe(201)
  expect((await send(`${admin}/entity-types/article/layouts`, 'PUT', { mainField: 'title', editConfig: { rows: [['title']] }, listConfig: { columns: ['title'] } })).ok).toBeTruthy()
  expect((await send(`${admin}/entity-types/article/generate-slug`, 'POST', { value: 'Hello World' })).ok).toBeTruthy()
  expect((await send(`${cms}/single/hero`, 'PUT', { data: { headline: 'Single' }, status: 'published' })).ok).toBeTruthy()
  expect((await send(`${cms}/single/hero`, 'GET')).ok).toBeTruthy()
  const doc = await (await send(`${cms}/article`, 'POST', { data: { title: 'Hello' }, slug: 'hello', status: 'published' })).json() as { id: string }
  expect((await send(`${cms}/article/${doc.id}`, 'PATCH', { data: { title: 'Draft edit' } })).ok).toBeTruthy()
  expect((await send(`${cms}/article/${doc.id}/discard-draft`, 'POST', {})).ok).toBeTruthy()
  const cloned = await send(`${cms}/article/${doc.id}/clone`, 'POST', {}); expect(cloned.status()).toBe(201)
  expect((await send(`${cms}/article/bulk/publish`, 'POST', { ids: [doc.id] })).ok).toBeTruthy()
  const wf = await (await send(`${admin}/workflows`, 'POST', { name: 'Review', entityUids: ['article'], isDefault: true, stages: [{ name: 'Draft' }, { name: 'Live' }] })).json() as { id: string; stages: { id: string }[] }
  expect((await send(`${cms}/article/${doc.id}/stage`, 'POST', { stageId: wf.stages[1].id })).ok).toBeTruthy()
  const dir = await (await send(`${cms}/media-folders`, 'POST', { name: 'Assets' })).json() as { id: string }
  expect((await send(`${cms}/media-folders`, 'GET')).ok).toBeTruthy()
  expect((await send(`${cms}/media-folders/${dir.id}`, 'DELETE')).ok).toBeTruthy()
  expect((await send(`${admin}/entity-groups/${grp.id}`, 'DELETE')).ok).toBeTruthy()
  expect((await send(`${admin}/audit-logs?limit=25`, 'GET')).ok).toBeTruthy()
  expect((await send(`${admin}/audit-logs/export?format=csv`, 'GET')).ok).toBeTruthy()
  const rSlug = `ed_${Date.now().toString(36)}`, role = await (await send('/api/v1/admin/roles', 'POST', { slug: rSlug, name: 'Editor', permissions: ['content:read'] })).json() as { id: string }
  expect((await send(`/api/v1/admin/roles/${role.id}`, 'PATCH', { name: 'Editor 2' })).ok).toBeTruthy()
  expect((await send(`/api/v1/admin/roles/${role.id}`, 'DELETE')).ok).toBeTruthy()
  expect((await send(`${admin}/end-user-roles`, 'GET')).ok).toBeTruthy()
  const eu = await send(`/api/v1/public/${slug}/auth/register`, 'POST', { email: `eu-${slug}@test.io`, password: 'Password-123' }); expect(eu.status()).toBe(201)
  const { jwt } = await eu.json() as { jwt: string }; expect((await request.get(`${API}/api/v1/public/${slug}/auth/me`, { headers: { authorization: `Bearer ${jwt}` } })).ok()).toBeTruthy()
  expect((await send('/api/v1/admin/email/config', 'GET')).ok).toBeTruthy(); expect((await send('/api/v1/admin/email/config', 'PUT', { from: 'qa@realstack.test' })).ok).toBeTruthy()
  const exp = await (await send(`${admin}/transfer/export`, 'POST', {})).json()
  expect((await send(`${admin}/transfer/import`, 'POST', { bundle: exp, dryRun: true })).ok).toBeTruthy()
  expect((await send(`${admin}/pages`, 'POST', { slug: 'hello', path: '/hello', title: 'Parity SSR', status: 'published', locale: 'fr' })).ok).toBeTruthy()
  const ssr = await request.get(`${API}/s/${slug}/hello`); expect(ssr.status()).toBe(200); expect(await ssr.text()).toContain('Parity SSR')
  expect(TOKEN).toBeTruthy()
})
