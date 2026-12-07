import test from 'node:test'
import assert from 'node:assert/strict'
import { MCP_TOOL_NAMES, callMcpTool } from '../src/mcp/cms-mcp-tools.js'
import { generateOpenApi } from '../src/cms/ai/openapi-generator.js'
import { InMemoryContentPlatformStore } from '../src/cms/admin/content-platform-stores.js'

test('OpenAPI and MCP advertise and execute content platform features', async () => {
  const expected = ['cms_graphql', 'cms_staging', 'cms_document_comments', 'cms_media_transform']
  assert.ok(expected.every((name) => MCP_TOOL_NAMES.includes(name as never)))
  const api = generateOpenApi(undefined) as any
  assert.ok(api.paths['/api/v1/graphql/{siteSlug}'])
  assert.ok(api.paths['/api/v1/admin/sites/{siteSlug}/staging/snapshot'])
  assert.ok(api.paths['/api/v1/admin/sites/{siteSlug}/documents/{id}/comments'])
  assert.ok(api.paths['/api/v1/cms/{siteSlug}/media/{mediaId}/transform'])
  const platform = new InMemoryContentPlatformStore()
  const deps = { platform, sites: { findBySlug: async () => ({ id: 'site-id' }) } }
  const snapshot = await callMcpTool(deps as any, 'cms_staging', { siteSlug: 'demo', action: 'snapshot', environment: 'draft' }) as any
  assert.equal(snapshot.environment, 'draft')
  const comment = await callMcpTool(deps as any, 'cms_document_comments', { siteSlug: 'demo', action: 'create', documentId: 'doc', body: 'Review' }) as any
  assert.equal(comment.body, 'Review')
})
