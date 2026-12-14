import { describe, expect, it } from 'vitest'
import { readdirSync, statSync, existsSync, readFileSync } from 'node:fs'
import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'

const appDir = join(dirname(fileURLToPath(import.meta.url)), '../src/app')

function walk(dir: string): string[] {
  const out: string[] = []
  for (const e of readdirSync(dir)) {
    const p = join(dir, e)
    if (statSync(p).isDirectory()) out.push(...walk(p))
    else out.push(p)
  }
  return out
}

describe('structure des routes publiques /s/:siteSlug/*', () => {
  it('pas de catch-all optionnel [[...path]] (non matché par le linking expo-router → Unmatched Route)', () => {
    const offenders = walk(appDir).filter((f) => f.includes('[[...'))
    expect(offenders).toEqual([])
  })

  it('les routes /s/:siteSlug existent : index.tsx (racine) + [...path].tsx (profond)', () => {
    const sDir = join(appDir, 's', '[siteSlug]')
    expect(existsSync(join(sDir, 'index.tsx'))).toBe(true)
    expect(existsSync(join(sDir, '[...path].tsx'))).toBe(true)
  })
})

describe('Studio API mapper and visual flows routes', () => {
  it('registers both interactive screens under the site-scoped Studio layout', () => {
    const studioDir = join(appDir, 'studio', '[siteSlug]')
    expect(existsSync(join(studioDir, 'api-mapper.tsx'))).toBe(true)
    expect(existsSync(join(studioDir, 'flows.tsx'))).toBe(true)
    const layout = readFileSync(join(studioDir, '_layout.tsx'), 'utf8')
    expect(layout).toContain('name="api-mapper"')
    expect(layout).toContain('name="flows"')
    expect(readFileSync(join(studioDir, 'api-mapper.tsx'), 'utf8')).toContain('Dry run preview')
    expect(readFileSync(join(studioDir, 'flows.tsx'), 'utf8')).toContain('Run history')
  })
})

describe('Studio hidden deep-link routes', () => {
  for (const routeName of ['end-users', 'social', 'canvas', 'vault', 'entries', 'api-mapper', 'taxonomies', 'settings', 'graphql', 'staging', 'status-page', 'consent', 'feedback']) {
    it(`registers ${routeName} while hiding only its tab button`, () => {
      const studioDir = join(appDir, 'studio', '[siteSlug]')
      const route = join(studioDir, `${routeName}.tsx`)
      const layout = readFileSync(join(studioDir, '_layout.tsx'), 'utf8')
      const options = layout.match(new RegExp(`<Tabs\\.Screen name="${routeName}" options=\\{\\{([^}]*)\\}\\} \\/>`))?.[1]

      expect(existsSync(route)).toBe(true)
      expect(options).toBeDefined()
      expect(options).toContain('tabBarButton: () => null')
      expect(options).not.toContain('href: null')
    })
  }
})

describe('CraftLauncher destinations', () => {
  it('registers every launcher route without excluding its deep link', () => {
    const studioDir = join(appDir, 'studio', '[siteSlug]')
    const layout = readFileSync(join(studioDir, '_layout.tsx'), 'utf8')
    const launcher = readFileSync(join(appDir, '../cms/studio/craft-launcher.tsx'), 'utf8')
    const declared = launcher.match(/const allRoutes = '([^']+)'/)
    expect(declared).toBeTruthy()
    const routes = declared?.[1].split(',') ?? []
    expect(routes).toHaveLength(82)
    for (const route of routes) {
      expect(existsSync(join(studioDir, `${route}.tsx`))).toBe(true)
      const start = layout.indexOf(`<Tabs.Screen name="${route}"`)
      expect(start).toBeGreaterThanOrEqual(0)
      const next = layout.indexOf('<Tabs.Screen name="', start + 1)
      expect(layout.slice(start, next < 0 ? layout.length : next)).not.toContain('href: null')
    }
    expect(existsSync(join(studioDir, 'plugin', '[name].tsx'))).toBe(true)
    const pluginStart = layout.indexOf('<Tabs.Screen name="plugin/[name]"')
    expect(pluginStart).toBeGreaterThanOrEqual(0)
    expect(layout.slice(pluginStart, layout.indexOf('<Tabs.Screen name="', pluginStart + 1))).not.toContain('href: null')
    const indexStart = layout.indexOf('<Tabs.Screen name="index"')
    expect(indexStart).toBeGreaterThanOrEqual(0)
    expect(layout.slice(indexStart, layout.indexOf('<Tabs.Screen name="', indexStart + 1))).not.toContain('href: null')
    expect(readFileSync(join(studioDir, 'index.tsx'), 'utf8')).toContain('href={`/studio/${siteSlug}/dashboard`')
  })
})

describe('SSR-safe app theme', () => {
  it('uses the hydration-stable color scheme hook for the root native tabs', () => {
    const appTabs = readFileSync(join(appDir, '../components/app-tabs.tsx'), 'utf8')
    expect(appTabs).toContain("from '@/hooks/use-color-scheme'")
    expect(appTabs).not.toContain("from 'react-native'")
  })
})

describe('startup splash interaction safety', () => {
  it('lets pointer input reach the app if the fading native splash stays mounted', () => {
    const splash = readFileSync(join(appDir, '../components/animated-icon.tsx'), 'utf8')
    expect(splash.match(/pointerEvents="none"/g)).toHaveLength(2)
  })
})
