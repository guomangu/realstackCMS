import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createCronScheduler } from '../src/core/cron-scheduler.js'
test('runs jobs and captures errors without throwing', async () => {
  const scheduler = createCronScheduler()
  scheduler.register('bad', { intervalMs: 1000, task: () => { throw Error('expected') } })
  assert.equal(await scheduler.runNow('bad'), true)
  assert.equal(scheduler.list()[0]?.errors.length, 1)
  scheduler.stop()
})
