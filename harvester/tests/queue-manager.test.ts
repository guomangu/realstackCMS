import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { jobId, queueName } from '../src/core/queue-manager.js'

describe('queue-manager', () => {
  it('sanitizes colons from queueName and keeps jobId collision-free', () => {
    assert.equal(queueName('sirene:v3'), 'harvest-sirene-v3')
    assert.notEqual(
      jobId('src', { externalId: 'c', parentId: 'a|b' }, 60_000),
      jobId('src', { externalId: 'b|c', parentId: 'a' }, 60_000)
    )
    assert.equal(
      jobId('src', { externalId: '42' }, 60_000),
      jobId('src', { externalId: '42' }, 119_999)
    )
  })
})
