import assert from 'node:assert/strict'
import { test } from 'node:test'
import { interpolateSiteVariables, resolveSiteThemeTokens } from '../src/theme-tokens.js'

test('theme resolution supplies mode defaults and merges color overrides and variables', () => {
  assert.deepEqual(resolveSiteThemeTokens({ mode: 'light', colors: { accent: '#f00' }, variables: { name: 'default' } }, { name: 'site', url: '/home' }), {
    mode: 'light', background: '#ffffff', surface: '#f8fafc', text: '#111827', border: '#d1d5db', accent: '#f00', variables: { name: 'site', url: '/home' },
  })
  assert.equal(resolveSiteThemeTokens({ mode: 'invalid' }).mode, 'dark')
})

test('site variables interpolate placeholders and replace absent values cleanly', () => {
  assert.equal(interpolateSiteVariables('Hi {{var.name}} at {{var.site.url}} {{var.missing}}', { name: 'Ada', site: { url: '/home' } }), 'Hi Ada at /home ')
})
