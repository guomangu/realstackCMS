import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { runSitesUsersCommand, usersPasswordCommand } from '../src/commands/sites-users.mjs'

describe('users password command', () => {
  it('patches password with authorization and current/next credentials', async () => {
    const calls = []
    const client = { patch: async (...args) => { calls.push(args); return { ok: true } } }
    await usersPasswordCommand({ client, siteSlug: 'demo site', token: 'jwt', currentPassword: 'old', newPassword: 'new' })
    await runSitesUsersCommand({ client, command: 'users', args: ['password', 'demo', '--token', 'jwt', '--current', 'old', '--next', 'new'] })
    assert.deepEqual(calls, [
      ['/api/v1/public/demo%20site/auth/password', { currentPassword: 'old', newPassword: 'new' }, { headers: { Authorization: 'Bearer jwt' } }],
      ['/api/v1/public/demo/auth/password', { currentPassword: 'old', newPassword: 'new' }, { headers: { Authorization: 'Bearer jwt' } }],
    ])
  })
})
