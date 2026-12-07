import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { normalizeSiteNavNode } from '../src/site-nav.mjs'

describe('normalizeSiteNavNode', () => {
  it('normalizes orientation and filters unsafe navigation items', () => {
    assert.deepEqual(normalizeSiteNavNode({ component: 'ui.site_nav', props: { title: 'Main', orientation: 'vertical' } }, [{ label: 'Home', href: '/home' }, { title: 'Unsafe', href: 'javascript:bad' }]), {
      type: 'ui.site_nav', title: 'Main', orientation: 'vertical', items: [{ label: 'Home', href: '/home' }, { label: 'Unsafe', href: '#' }],
    })
  })
  it('rejects nodes that are not site navigation', () => assert.equal(normalizeSiteNavNode({ type: 'ui.content_card' }), null))
})
