import { test } from 'node:test'
import { strict as assert } from 'node:assert'
import { Hono } from 'hono'
import { normalizeSiteTheme } from '../src/cms/pages/site-theme.js'
import { createAdminSiteThemeRouter } from '../src/routes/cms-admin-site-theme.js'
import { validateSubmissionV2 } from '../src/cms/plugins/builtin/forms/forms-logic.js'

test('theme permits mode switching by default and persists opt-out patches', async () => {
  assert.equal(normalizeSiteTheme().allowUserModeSwitch, true)
  assert.equal(normalizeSiteTheme({ allowUserModeSwitch: false }).allowUserModeSwitch, false)
  const site: Record<string, unknown> = { id: 's', slug: 'site', themeTokens: {}, siteVariables: {} }
  const app = new Hono().route('/', createAdminSiteThemeRouter({ sites: { findBySlug: async () => site, update: async (_id: string, patch: Record<string, unknown>) => Object.assign(site, patch) } } as never))
  const response = await app.request('/api/v1/admin/sites/site/theme', { method: 'PATCH', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ allowUserModeSwitch: false }) })
  assert.equal(response.status, 200)
  assert.equal((await response.json() as { allowUserModeSwitch: boolean }).allowUserModeSwitch, false)
  assert.deepEqual(site.themeTokens, { allowUserModeSwitch: false })
})

test('repeater bounds and nested required fields are validated safely', () => {
  const form = { fields: [{ name: 'rows', type: 'repeater', minItems: 2, maxItems: 3, subFields: [{ name: 'title', type: 'text', label: 'Title', required: true }] }] } as never
  const tooFew = validateSubmissionV2(form, { rows: [{}] }, {})
  assert.ok(tooFew.some((error) => error.includes('Trop peu')))
  assert.ok(tooFew.some((error) => error.includes('rows.title')))
  const tooMany = validateSubmissionV2(form, { rows: [{ title: '1' }, { title: '2' }, { title: '3' }, { title: '4' }] }, {})
  assert.ok(tooMany.some((error) => error.includes('Trop d')))
})
