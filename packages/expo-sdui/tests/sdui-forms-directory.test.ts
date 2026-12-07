import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { normalizeFormsDirectoryNode } from '../src/forms-directory.mjs'

describe('normalizeFormsDirectoryNode', () => {
  it('normalizes forms and applies a bounded requested limit', () => {
    assert.deepEqual(normalizeFormsDirectoryNode({ component: 'ui.forms_directory', props: { title: 'Forms', limit: 1 } }, [{ uid: 'contact', name: 'Contact' }, { uid: 'signup', title: 'Sign up' }, null]), {
      type: 'ui.forms_directory', title: 'Forms', limit: 1, items: [{ uid: 'contact', name: 'Contact', title: 'Contact', description: '' }],
    })
  })
  it('rejects nodes from other widgets', () => assert.equal(normalizeFormsDirectoryNode({ type: 'ui.heading_text' }), null))
})
