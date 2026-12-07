import { test } from 'node:test'
import assert from 'node:assert/strict'
import { analyticsCommand } from '../src/commands/analytics.mjs'
test('analytics summary route and range', async () => { let url; await analyticsCommand({client:{get: async x => (url=x)},sub:'summary',args:['demo','--range','24h']}); assert.match(url,/range=24h/) })
