import React from 'react'
// @ts-expect-error react-dom ships the runtime entry; this workspace omits its declaration package.
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it, vi } from 'vitest'

vi.mock('expo-router', () => ({ Link: () => null, useRouter: () => ({ push: vi.fn(), replace: vi.fn() }) }))
vi.mock('expo-router/head', () => ({ default: () => null }))
vi.mock('expo-router/html', () => ({
  ScrollViewStyleReset: () => null,
  useServerDocumentContext: () => ({
    htmlAttributes: { 'data-router-html': 'yes' },
    bodyAttributes: { 'data-router-body': 'yes' },
    headNodes: 'ROUTER_HEAD_NODE',
    bodyNodes: 'ROUTER_BODY_NODE',
  }),
}))

import RootHtml from '../src/app/+html'
import { generateMetadata as homeMetadata } from '../src/app/index'
import { generateMetadata as loginMetadata } from '../src/app/login'
import { generateMetadata as studioMetadata } from '../src/app/studio'

describe('Expo SDK 58 initial document metadata', () => {
  it('exports route titles for the three public entry points', () => {
    expect(homeMetadata().title).toBe('Accueil — RealStackCMS')
    expect(loginMetadata().title).toBe('Connexion — RealStackCMS')
    expect(studioMetadata().title).toBe('Studio — RealStackCMS')
  })

  it('keeps router head/body nodes in the server document context', () => {
    const html = renderToStaticMarkup(React.createElement(RootHtml, {
      pathname: '/', children: React.createElement('main', null, 'APP_CONTENT'),
    }))
    expect(html).toContain('ROUTER_HEAD_NODE')
    expect(html).toContain('ROUTER_BODY_NODE')
    expect(html).toContain('data-router-html="yes"')
    expect(html).toContain('data-router-body="yes"')
    expect(renderToStaticMarkup(React.createElement(RootHtml, { pathname: '/unknown', children: 'APP' })))
      .toContain('<title>RealStackCMS</title>')
  })

  it('marks the Studio and nested routes noindex in the initial HTML only', () => {
    const studio = React.createElement(RootHtml, { pathname: '/studio/site', children: 'APP' })
    const home = React.createElement(RootHtml, { pathname: '/', children: 'APP' })
    expect(renderToStaticMarkup(studio)).toMatch(/<meta name="robots" content="noindex, nofollow"\/>/)
    expect(renderToStaticMarkup(home)).not.toContain('name="robots"')
  })
})
