import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { filterModerationItems } from '../src/moderation-filter.mjs'

describe('filterModerationItems', () => {
  it('matches status, form and case-insensitive query across text/data', () => {
    const items = [
      { moderationStatus: 'pending', formUid: 'contact', formName: 'Contact Us', data: { name: 'Ada' } },
      { moderationStatus: 'published', formUid: 'contact', formName: 'Contact Us', data: { name: 'Grace' } },
      { moderationStatus: 'pending', formUid: 'signup', formName: 'Signup', data: { name: 'Ada' } },
    ]
    assert.deepEqual(filterModerationItems(items, { status: 'pending', formUid: 'contact', query: 'ADA' }), [items[0]])
  })
  it('returns an empty list for invalid item collections', () => {
    assert.deepEqual(filterModerationItems(null), [])
  })
})
