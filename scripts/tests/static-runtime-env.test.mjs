import assert from 'node:assert/strict'
import test from 'node:test'
import { runtimeEnvScript } from '../static-runtime-env.mjs'

test('le proxy sélectionne une API relative et le serveur direct conserve son URL', () => {
  assert.match(runtimeEnvScript('http://localhost:3000', true), /"API_BASE_URL":"\/"/)
  assert.match(runtimeEnvScript('http://localhost:3000', false), /"API_BASE_URL":"http:\/\/localhost:3000"/)
  assert.equal(runtimeEnvScript(undefined, false), '')
})

test('les URL injectées ne peuvent pas fermer le script', () => {
  const script = runtimeEnvScript('</script><script>alert(1)', false)
  assert.equal((script.match(/<\/script>/g) ?? []).length, 1)
})
