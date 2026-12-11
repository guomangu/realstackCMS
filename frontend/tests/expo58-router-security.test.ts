import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

type PackageLock = {
  packages: Record<string, { version?: string; dependencies?: Record<string, string>; optionalDependencies?: Record<string, string> }>
}

const lockfiles = [
  { name: 'workspace', path: join(__dirname, '../../package-lock.json'), routerPaths: ['frontend/node_modules/expo-router', 'node_modules/expo-router'] },
  { name: 'frontend standalone', path: join(__dirname, '../package-lock.json'), routerPaths: ['node_modules/expo-router'] },
]

function readLock(path: string): PackageLock {
  return JSON.parse(readFileSync(path, 'utf8')) as PackageLock
}

function resolvePackage(lock: PackageLock, parent: string, name: string): string | null {
  const parts = parent.split('/')
  while (parts.length) {
    if (parts.at(-2) === 'node_modules') parts.splice(parts.length - 2, 2)
    else parts.pop()
    const candidate = [...parts, 'node_modules', name].filter(Boolean).join('/')
    if (lock.packages[candidate]) return candidate
  }
  return null
}

function routerSecurityDependencies(lock: PackageLock, start: string): string[] {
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
      const resolved = resolvePackage(lock, path, name)
      if (resolved) pending.push(resolved)
    }
  }
  return [...found]
}

describe('Expo Router SDK 58 security contract', () => {
  it.each(lockfiles)('$name lock uses Router 58 without vulnerable query decoders', ({ path, routerPaths }) => {
    const lock = readLock(path)
    const routerPath = routerPaths.find((candidate) => lock.packages[candidate])
    expect(routerPath).toBeDefined()
    expect(lock.packages[routerPath!]?.version).toMatch(/^58\./)
    expect(routerSecurityDependencies(lock, routerPath!)).toEqual([])
  })
})
