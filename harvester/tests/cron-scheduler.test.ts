import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createCronScheduler, cronMatches } from '../src/core/cron-scheduler.js'
test('runs jobs and captures errors without throwing', async () => {
  const scheduler = createCronScheduler()
  scheduler.register('bad', { intervalMs: 1000, task: () => { throw Error('expected') } })
  assert.equal(await scheduler.runNow('bad'), true)
  assert.equal(scheduler.list()[0]?.errors.length, 1)
  scheduler.stop()
})

test('matches five-field cron expressions', () => {
  assert.equal(cronMatches('*/5 * * * *', new Date(2026, 0, 2, 3, 10)), true)
  assert.equal(cronMatches('*/5 * * * *', new Date(2026, 0, 2, 3, 11)), false)
  assert.equal(cronMatches('0 0 * * *', new Date(2026, 0, 2, 0, 0)), true)
  assert.equal(cronMatches('0 0 * * *', new Date(2026, 0, 2, 0, 1)), false)
})

test('overlap guard skips a task already in progress', async () => {
  const scheduler = createCronScheduler()
  let release!: () => void
  scheduler.register('slow', { intervalMs: 1000, task: () => new Promise<void>((resolve) => { release = resolve }) })
  const first = scheduler.runNow('slow')
  assert.equal(await scheduler.runNow('slow'), false)
  release()
  assert.equal(await first, true)
})
