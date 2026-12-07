import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { buildSubscribePayload, normalizeNewsletterSignupNode } from '../src/crm.mjs'
describe('crm helpers', () => {
  it('normalizes signup node', () => assert.equal(normalizeNewsletterSignupNode().props.buttonLabel, 'Subscribe'))
  it('builds subscribe payload', () => assert.deepEqual(buildSubscribePayload(' A@B.COM ', 'A'), {email:'a@b.com',name:'A'}))
})
