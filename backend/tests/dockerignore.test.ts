import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import test from 'node:test'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '../..')
const rules = (context: string) => readFileSync(resolve(root, context, '.dockerignore'), 'utf8')
  .split(/\r?\n/).map(line => line.trim()).filter(line => line && !line.startsWith('#'))

for (const context of ['.', 'backend', 'frontend']) {
  test(`Docker context ${context} excludes environment files and dependencies`, () => {
    const patterns = rules(context)
    assert.ok(patterns.some(pattern => pattern === '.env*' || pattern === '**/.env*'), 'environment files are excluded')
    assert.ok(patterns.some(pattern => pattern === 'node_modules' || pattern === '**/node_modules'), 'dependencies are excluded')
    assert.ok(!patterns.some(pattern => pattern.startsWith('!') && /(?:\.env|node_modules)/.test(pattern)), 'sensitive exclusions are not negated')
    if (context === '.') assert.ok(patterns.some(pattern => pattern === 'data' || pattern === 'data/**'), 'root data is excluded')
  })
}
