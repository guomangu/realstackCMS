import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { formsPendingCommand, formsBulkModerateCommand } from '../src/commands/forms.mjs'

describe('forms moderation queue', () => {
  it('passes query and form filters to pending submissions', async () => {
    let path
    await formsPendingCommand({ client: { get: async (value) => { path = value; return [] } }, site: 'demo site', q: 'review me', formUid: 'contact' })
    assert.equal(path, '/api/v1/admin/sites/demo%20site/submissions?moderationStatus=pending&q=review+me&formUid=contact')
  })
  it('bulk moderates selected submission IDs', async () => {
    let request
    await formsBulkModerateCommand({ client: { post: async (...args) => { request = args } }, site: 'demo', idsCsv: 'a,b', status: 'rejected' })
    assert.deepEqual(request, ['/api/v1/admin/sites/demo/submissions/bulk-moderate', { ids: ['a', 'b'], status: 'rejected' }])
  })
})
