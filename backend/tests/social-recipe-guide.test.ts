import assert from 'node:assert/strict'
import { test } from 'node:test'
import { generateLlmsDoc } from '../src/cms/ai/ai-llms-doc.js'

test('llms guide describes the generated social shell and its real feature limits', () => {
  const guide = generateLlmsDoc()
  assert.match(guide, /photo-first home timeline/)
  assert.match(guide, /siteVariables\.recipeId/)
  assert.match(guide, /integrated .*composer/)
  assert.match(guide, /does not seed forum text or orphan comments/)
  assert.match(guide, /social\/following\/post.*published posts ordered by/)
  assert.match(guide, /Stories are photo-only/)
  assert.match(guide, /POST \/stories\/:storyId\/seen.*idempotent and persisted/)
  assert.match(guide, /does not implement video stories\/highlights, Reels, direct messages or algorithmic ranking/)
})
