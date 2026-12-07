import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { buildMarkdownDocument } from '../src/markdown.mjs'

describe('buildMarkdownDocument', () => {
  it('creates escaped frontmatter and a markdown heading/body', () => {
    assert.equal(buildMarkdownDocument({ title: 'Hello: "world"', slug: 'hello', author: 'Ada', tags: [' news ', '', 'wiki'], body: 'Line one\r\n\r\nLine two' }), '---\ntitle: "Hello: \\"world\\""\nslug: "hello"\nauthor: "Ada"\ntags:\n  - "news"\n  - "wiki"\n---\n\n# Hello: "world"\n\nLine one\n\nLine two\n')
  })
})
