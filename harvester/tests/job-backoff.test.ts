import { test } from 'node:test'
import * as assert from 'node:assert/strict'
import { calculateBackoffDelay, classifyHttpStatus, shouldRetry } from '../src/core/job-backoff.js'

test('calculateBackoffDelay - backoff exponentiel avec jitter', () => {
  const delay1 = calculateBackoffDelay(1)
  const delay2 = calculateBackoffDelay(2)
  const delay3 = calculateBackoffDelay(3)
  
  // Vérifie que le délai augmente exponentiellement
  assert.ok(delay2 >= delay1 * 2)
  assert.ok(delay3 >= delay2 * 2)
  
  // Vérifie que le délai ne dépasse pas le max
  const maxDelay = 15 * 60_000
  assert.ok(delay1 <= maxDelay)
  assert.ok(delay2 <= maxDelay)
  assert.ok(delay3 <= maxDelay)
})

test('classifyHttpStatus - classification HTTP', () => {
  // 4xx permanent
  assert.equal(classifyHttpStatus(400), 'permanent')
  assert.equal(classifyHttpStatus(404), 'permanent')
  assert.equal(classifyHttpStatus(429), 'retryable') // 429 est retryable
  
  // 5xx retryable
  assert.equal(classifyHttpStatus(500), 'retryable')
  assert.equal(classifyHttpStatus(503), 'retryable')
  
  // Autres codes
  assert.equal(classifyHttpStatus(200), 'fatal')
  assert.equal(classifyHttpStatus(301), 'fatal')
})

test('shouldRetry - détermine si un job doit être retenté', () => {
  // Retryable status
  assert.ok(shouldRetry(new Error(), 500))
  assert.ok(shouldRetry(new Error(), 429))
  
  // Permanent status
  assert.ok(!shouldRetry(new Error(), 400))
  assert.ok(!shouldRetry(new Error(), 404))
  
  // No status
  assert.ok(!shouldRetry(new Error()))
})