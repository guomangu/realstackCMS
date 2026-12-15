import { afterEach, describe, expect, it, vi } from 'vitest'
import { createElement } from 'react'
import { cleanup, render, screen } from '@testing-library/react'
import { guardStudioScreen } from '../src/components/site-build-guard'

const state = vi.hoisted(() => ({ siteBuild: null as null | { siteSlug: string } }))
vi.mock('../src/lib/site-build', () => ({ get siteBuild() { return state.siteBuild } }))
vi.mock('expo-router', () => ({
  Redirect: ({ href }: { href: string }) => createElement('span', null, 'redirect:' + href),
}))

const Studio = () => createElement('span', null, 'Studio')
const GuardedStudio = guardStudioScreen(Studio)

describe('accès Studio en mode application publique', () => {
  afterEach(() => { cleanup(); state.siteBuild = null })

  it('conserve Studio dans le CMS habituel', () => {
    render(createElement(GuardedStudio))
    expect(screen.getByText('Studio')).toBeTruthy()
  })

  it('redirige vers l’accueil quand un site est configuré', () => {
    state.siteBuild = { siteSlug: 'mon-site' }
    render(createElement(GuardedStudio))
    expect(screen.getByText('redirect:/')).toBeTruthy()
    expect(screen.queryByText('Studio')).toBeNull()
  })
})
