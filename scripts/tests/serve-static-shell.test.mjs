import assert from 'node:assert/strict'
import test from 'node:test'
import { createSpaShell } from '../spa-shell.mjs'

test('dynamic fallback clears Expo 58 prerender and hydration marker, preserving entry bundle', () => {
  const html = '<html><body><div id="root"><!--$--><div>Accueil pré-rendu</div><!--/$--></div>' +
    '<script defer="" src="/_expo/static/js/web/entry-hash.js"></script>' +
    '<script id="_R_">globalThis.__EXPO_ROUTER_HYDRATE__=true;</script></body></html>'
  const shell = createSpaShell(html)

  assert.match(shell, /<div id="root"><\/div>/)
  assert.doesNotMatch(shell, /Accueil pré-rendu|__EXPO_ROUTER_HYDRATE__|id="_R_"/)
  assert.match(shell, /<script defer="" src="\/_expo\/static\/js\/web\/entry-hash\.js"><\/script>/)
})

test('dynamic fallback also removes the Expo Router module hydration marker', () => {
  const html = '<div id="root"><p>Home</p></div><script src="/_expo/static/js/web/entry.js"></script>' +
    '<script type="module">globalThis.__EXPO_ROUTER_HYDRATE__=true;</script>'
  assert.doesNotMatch(createSpaShell(html), /Home|__EXPO_ROUTER_HYDRATE__/)
})
