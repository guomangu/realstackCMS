import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import test from 'node:test'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '../..')

test('production Caddy serves the configured host without exposing internal endpoints', () => {
  const config = readFileSync(resolve(root, 'infra/caddy/Caddyfile.prod'), 'utf8')
    .split('\n').map(line => line.replace(/\s*#.*$/, '')).join('\n')
  assert.ok(config.includes('{$CMS_ADMIN_HOST}'), 'Caddy uses the configured admin host')
  assert.ok(/\bask\s+http:\/\/backend(?::\d+)?\/internal\/tls-ask\b/.test(config), 'TLS ask uses the private backend')
  const internalMatchers = [...config.matchAll(/(@[\w-]+)\s+path\s+([^\n]*\/(?:internal|metrics)[^\n]*)/g)].map(match => match[1])
  for (const matcher of internalMatchers) {
    assert.equal(config.includes(`reverse_proxy ${matcher} `), false, 'internal matchers are never proxied')
  }
  for (const line of config.split('\n').filter(line => /\breverse_proxy\b/.test(line))) {
    assert.equal(/\/(?:internal|metrics)/.test(line), false, 'reverse proxy does not target an internal path')
  }
})
