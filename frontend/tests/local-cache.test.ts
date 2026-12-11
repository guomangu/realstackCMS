import { describe, expect, it } from 'vitest'
import { cacheGet, cacheInvalidate, cacheKey, cacheSet } from '../src/services/local-cache'

describe('local-cache (couche 2)', () => {
  it('set/get avec TTL valide', async () => {
    await cacheSet('k1', { a: 1 }, 60)
    expect(await cacheGet('k1')).toEqual({ a: 1 })
  })

  it('persiste le cache de pages publiques par défaut', async () => {
    await cacheSet('public:site-page', { title: 'Accueil' }, 60)
    expect(localStorage.getItem('cms:cache:public:site-page')).not.toBeNull()
    expect(await cacheGet('public:site-page')).toEqual({ title: 'Accueil' })
  })

  it('entrée expirée -> null', async () => {
    await cacheSet('old', 'x', -1)
    expect(await cacheGet('old')).toBeNull()
  })

  it('garde le cache éphémère en mémoire sans le persister', async () => {
    await cacheSet('private:session', { email: 'admin@example.test' }, 60, false)
    expect(await cacheGet('private:session', false)).toEqual({ email: 'admin@example.test' })
    expect(localStorage.getItem('cms:cache:private:session')).toBeNull()
  })

  it('purge les entrées persistées à la déconnexion', async () => {
    await cacheSet('private:session', { email: 'admin@example.test' })
    await cacheInvalidate('')
    expect(await cacheGet('private:session')).toBeNull()
    expect(localStorage.length).toBe(0)
  })

  it('cacheInvalidate ne supprime que les clés correspondantes', async () => {
    await cacheSet('site:1', 1, 60)
    await cacheSet('doc:1', 2, 60)
    await cacheInvalidate('site:')
    expect(await cacheGet('site:1')).toBeNull()
    expect(await cacheGet('doc:1')).toBe(2)
  })

  it('cacheKey est déterministe', () => {
    expect(cacheKey('a', 1, { b: 2 })).toBe(cacheKey('a', 1, { b: 2 }))
  })
})
