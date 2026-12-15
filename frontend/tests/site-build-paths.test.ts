import { describe, expect, it } from 'vitest'
import { isSiteBuildPrivatePath, siteBuildPublicPath } from '../src/lib/site-build-paths'

describe('routage public d’une application de site', () => {
  it('réserve Studio et les écrans de connexion', () => {
    for (const path of ['/studio', '/studio/mon-site', '/login', '/accept-invitation', '/reset-password']) {
      expect(isSiteBuildPrivatePath(path), path).toBe(true)
    }
    for (const path of ['/', '/articles', '/studio-photos', '/s/mon-site']) {
      expect(isSiteBuildPrivatePath(path), path).toBe(false)
    }
  })

  it('utilise la racine pour le site configuré et conserve les liens historiques', () => {
    expect(siteBuildPublicPath('mon-site', '/s/mon-site', 'mon-site')).toBe('/')
    expect(siteBuildPublicPath('mon-site', '/s/mon-site?x=1', 'mon-site')).toBe('/?x=1')
    expect(siteBuildPublicPath('mon-site', '/s/mon-site/articles', 'mon-site')).toBe('/articles')
    expect(siteBuildPublicPath('autre-site', '/s/autre-site/articles', 'mon-site')).toBe('/s/autre-site/articles')
    expect(siteBuildPublicPath('mon-site', '/s/mon-site/articles')).toBe('/s/mon-site/articles')
  })
})
