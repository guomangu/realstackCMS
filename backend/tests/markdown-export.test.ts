import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createCmsMarkdownRouter } from '../src/routes/cms-markdown.js'

test('markdown export renders safe frontmatter and RichText blocks from published content', async () => {
  const fields = ['title', 'body', 'author', 'tags', 'secret'].map((name) => ({ name, public: true }))
  const docs = [{ id: '1', slug: 'hello world', status: 'published', data: { title: 'Hello: World', author: 'Alice', tags: ['guide'], secret: 'private', body: { type: 'doc', nodes: [{ type: 'heading', level: 2, nodes: [{ text: 'Intro' }] }, { type: 'paragraph', nodes: [{ text: 'Readable text' }] }, { type: 'bullet_list', nodes: [{ type: 'list_item', nodes: [{ text: 'First item' }] }] }, { type: 'code_block', nodes: [{ text: 'const x = 1' }] }] } } }, { id: '2', slug: 'draft', status: 'draft', data: { title: 'Draft' } }]
  const deps: any = { sites: { findBySlug: async (slug: string) => slug === 'demo' ? { id: 's1', slug } : null }, registry: { getSchema: async () => ({ entityTypes: [{ uid: 'article', fields }] }) }, service: { documents: () => ({ findMany: async () => ({ items: docs }) }) } }
  const router = createCmsMarkdownRouter(deps); router.onError((e, c) => c.json({ error: e.message }, (e as any).status ?? 500))
  const response = await router.request('/api/v1/render/demo/markdown/article/hello%20world'), text = await response.text()
  assert.equal(response.status, 200); assert.match(response.headers.get('content-type')!, /text\/markdown/)
  assert.match(response.headers.get('content-disposition')!, /hello-world\.md/)
  assert.match(text, /title: "Hello: World"/); assert.match(text, /## Intro/); assert.match(text, /Readable text/); assert.match(text, /- First item/); assert.match(text, /const x = 1/)
  assert.doesNotMatch(text, /private|secret/)
})

test('markdown export excludes drafts and returns 404 for unknown site or entity', async () => {
  const router = createCmsMarkdownRouter({ sites: { findBySlug: async (slug: string) => slug === 'demo' ? { id: 's1', slug } : null }, registry: { getSchema: async () => ({ entityTypes: [{ uid: 'post', fields: [] }] }) }, service: { documents: () => ({ findMany: async () => ({ items: [{ slug: 'draft', status: 'draft', data: {} }] }) }) } } as any)
  router.onError((e, c) => c.json({ error: e.message }, (e as any).status ?? 500))
  assert.equal((await router.request('/api/v1/render/missing/markdown/post/a')).status, 404)
  assert.equal((await router.request('/api/v1/render/demo/markdown/unknown/a')).status, 404)
  assert.equal((await router.request('/api/v1/render/demo/markdown/post/draft')).status, 404)
})
