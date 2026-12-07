import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { normalizeThemeSwitcherNode, resolveVisitorThemeMode } from '../src/visitor-theme.mjs'

describe('visitor theme helpers', () => {
  it('uses a valid visitor override, otherwise the default or light fallback', () => {
    assert.equal(resolveVisitorThemeMode('dark', 'dim'), 'dim')
    assert.equal(resolveVisitorThemeMode('dark', 'invalid'), 'dark')
    assert.equal(resolveVisitorThemeMode('invalid', null), 'light')
  })
  it('normalizes the switcher while retaining safe props and children', () => {
    assert.deepEqual(normalizeThemeSwitcherNode({ component: 'ui.theme_switcher', resolvedProps: { title: 'Theme' }, children: [] }), {
      type: 'ThemeSwitcher', props: { title: 'Theme' }, children: [],
    })
    assert.equal(normalizeThemeSwitcherNode({ type: 'ui.content_card' }), null)
  })
})
