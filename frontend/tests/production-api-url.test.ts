import { spawnSync } from 'node:child_process'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

const script = join(__dirname, '../scripts/validate-api-url.mjs')

function validate(value: string) {
  return spawnSync(process.execPath, [script], {
    encoding: 'utf8',
    env: { NODE_ENV: 'test', EXPO_PUBLIC_API_URL: value },
  })
}

describe('production API origin', () => {
  it.each(['https://api.acme.io', 'https://api.acme.io:8443/'])('accepts a public HTTPS origin', (value) => {
    const result = validate(value)
    expect(result.status).toBe(0)
    expect(result.stderr).toBe('')
  })

  it.each([
    '', 'http://api.acme.io', 'https://localhost', 'https://api.localhost',
    'https://api.local', 'https://api.internal', 'https://api.test', 'https://api.example',
    'https://api.invalid', 'https://api.example.com', 'https://127.0.0.1',
    'https://8.8.8.8', 'https://[::1]', 'https://api.acme.io/path',
    'https://api.acme.io?query', 'https://api.acme.io#fragment',
    'https://user:fake-credential@api.acme.io',
  ])('rejects an invalid origin without disclosing it', (value) => {
    const result = validate(value)
    expect(result.status).toBe(1)
    expect(result.stderr).toContain('EXPO_PUBLIC_API_URL')
    expect(result.stderr).not.toContain('fake-credential')
  })
})
