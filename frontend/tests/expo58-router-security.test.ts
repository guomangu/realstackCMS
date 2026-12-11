import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

const lock = JSON.parse(readFileSync(join(process.cwd(), '../package-lock.json'), 'utf8')) as {
  packages: Record<string, { version?: string; dependencies?: Record<string, string>; optionalDependencies?: Record<string, string> }>
}

function resolvePackage(parent: string, name: string): string | null {
  const parts = parent.split('/')
  while (parts.length) {
    if (parts.at(-2) === 'node_modules') parts.splice(parts.length - 2, 2)
    else parts.pop()
    const candidate = [...parts, 'node_modules', name].filter(Boolean).join('/')
    if (lock.packages[candidate]) return candidate
  }
  return null
}

function routerSecurityDependencies(start: string): string[] {
  const pending = [start]
  const visited = new Set<string>()
  const forbidden = new Set(['query-string', 'decode-uri-component'])
  const found = new Set<string>()
  while (pending.length) {
    const path = pending.pop()!
    if (visited.has(path)) continue
    visited.add(path)
    const entry = lock.packages[path]
    for (const name of Object.keys({ ...entry?.dependencies, ...entry?.optionalDependencies })) {
      if (forbidden.has(name)) found.add(name)
      const resolved = resolvePackage(path, name)
      if (resolved) pending.push(resolved)
    }
  }
  return [...found]
}

describe('Expo Router SDK 58 security contract', () => {
  it('uses Expo Router 58 and does not resolve the vulnerable query decoding chain', () => {
    const routerPath = ['frontend/node_modules/expo-router', 'node_modules/expo-router']
      .find((path) => lock.packages[path])
    expect(routerPath).toBeDefined()
    expect(lock.packages[routerPath!]?.version).toMatch(/^58\./)
    expect(routerSecurityDependencies(routerPath!)).toEqual([])
  })
})
