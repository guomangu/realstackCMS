import { test } from 'node:test'
import assert from 'node:assert/strict'
import { redirectsCommand } from '../src/commands/redirects.mjs'

test('redirect commands use the legacy CMS redirects route', async () => {
  const calls = []
  const client = {
    get: async (url) => calls.push(['GET', url]),
    post: async (url, body) => calls.push(['POST', url, body]),
    delete: async (url) => calls.push(['DELETE', url]),
  }
  await redirectsCommand({ client, sub: 'list', args: ['site a'] })
  await redirectsCommand({ client, sub: 'add', args: ['site a', '/from', '/to', '301'] })
  await redirectsCommand({ client, sub: 'delete', args: ['site a', 'redirect/1'] })
  assert.deepEqual(calls, [
    ['GET', '/api/v1/admin/sites/site%20a/cms-redirects'],
    ['POST', '/api/v1/admin/sites/site%20a/cms-redirects', { sourcePath: '/from', targetUrl: '/to', statusCode: 301 }],
    ['DELETE', '/api/v1/admin/sites/site%20a/cms-redirects/redirect%2F1'],
  ])
})
