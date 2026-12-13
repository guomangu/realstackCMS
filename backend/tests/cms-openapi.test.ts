import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { generateOpenApi } from '../src/cms/ai/openapi-generator.js'
import { generateLlmsDoc } from '../src/cms/ai/ai-llms-doc.js'
import type { EntityTypeDef } from '../src/cms/registry/registry.types.js'

describe('generateOpenApi (OpenAPI 3.1 complet)', () => {
  it('expose les routes système et génère les schémas JSON par entité', () => {
    const entities: EntityTypeDef[] = [
      {
        id: 'e1',
        siteId: 's1',
        uid: 'article',
        displayName: 'Article',
        singularName: 'article',
        pluralName: 'articles',
        kind: 'collection',
        fields: [
          { name: 'title', label: 'Titre', fieldType: 'string', required: true, searchable: true, indexed: false, unique: false, localized: false },
          { name: 'body', label: 'Contenu', fieldType: 'richtext', required: false, searchable: true, indexed: false, unique: false, localized: false },
          { name: 'author', label: 'Auteur', fieldType: 'relation', required: true, searchable: false, indexed: false, unique: false, localized: false },
        ],
      },
    ]

    const spec = generateOpenApi('demo', entities)
    assert.equal(spec.openapi, '3.1.0')
    assert.equal(spec.info.title, 'RealStack CMS — demo')
    assert.ok('/api/v1/auth/status' in spec.paths)
    assert.ok('/api/v1/admin/sites/{siteSlug}/views' in spec.paths)
    assert.ok('/api/v1/cms/{siteSlug}/{entityUid}/semantic' in spec.paths)
    assert.ok('/api/v1/plugins' in spec.paths)
    assert.ok('/health/ready' in spec.paths)
    for (const path of [
      '/api/v1/render/{siteSlug}/surveys/{slug}/respond',
      '/api/v1/admin/sites/{siteSlug}/surveys/{id}/stats',
      '/api/v1/render/{siteSlug}/vault/{token}/access',
      '/api/v1/admin/sites/{siteSlug}/classifieds/inquiries',
      '/api/v1/admin/sites/{siteSlug}/certificates/{id}/revoke',
    ]) assert.ok(path in spec.paths, `missing OpenAPI path ${path}`)

    const schema = spec.components.schemas.Data_article as { required: string[]; properties: Record<string, { type?: string }> }
    assert.deepEqual(schema.required, ['title'])
    assert.equal(schema.properties.title.type, 'string')
    assert.equal(schema.properties.body.type, 'object')
  })

  it('documents API-only provisioning, actual routes and required scopes', () => {
    const spec = generateOpenApi(undefined) as any
    const scoped: [string, string, string][] = [
      ['/api/v1/admin/sites', 'post', 'site:write'],
      ['/api/v1/ai/capabilities', 'get', 'ai:read'],
      ['/api/v1/ai/snapshots', 'get', 'ai:read'],
      ['/api/v1/ai/blueprint', 'post', 'blueprint:apply'],
      ['/api/v1/ai/blueprint/macro', 'post', 'blueprint:apply'],
      ['/api/v1/admin/sites/{siteSlug}/entity-types', 'post', 'schema:write'],
      ['/api/v1/cms/{siteSlug}/media', 'post', 'media:write'],
      ['/api/v1/cms/{siteSlug}/{entityUid}', 'post', 'content:write'],
      ['/api/v1/cms/{siteSlug}/{entityUid}/{id}/publish', 'post', 'content:publish'],
      ['/api/v1/admin/sites/{siteSlug}/end-users', 'get', 'site:read'],
      ['/api/v1/admin/sites/{siteSlug}/social/comments/{id}', 'patch', 'site:write'],
    ]
    for (const [path, method, scope] of scoped) assert.equal(spec.paths[path][method]['x-required-scope'], scope, `${method.toUpperCase()} ${path}`)
    for (const path of [
      '/api/v1/public/{siteSlug}/auth/register', '/api/v1/public/{siteSlug}/auth/login',
      '/api/v1/public/{siteSlug}/social/posts/{entityUid}/{documentId}/like',
      '/api/v1/public/{siteSlug}/social/posts/{entityUid}/{documentId}/comments',
      '/api/v1/public/{siteSlug}/social/profiles/{handle}/follow',
    ]) assert.ok(path in spec.paths, `missing OpenAPI path ${path}`)
    assert.ok('/api/v1/admin/sites/{siteSlug}/entity-types' in spec.paths)
    assert.ok(!('/api/v1/admin/sites/{siteSlug}/entities' in spec.paths))
    assert.ok(!('/api/v1/ai/blueprint/apply' in spec.paths))
    assert.ok('endUserBearer' in spec.components.securitySchemes)
    const tokenScopes = spec.paths['/api/v1/admin/tokens'].post.requestBody.content['application/json'].schema.properties.scopes.items.enum as string[]
    assert.ok(tokenScopes.includes('blueprint:apply'))
    assert.ok(tokenScopes.includes('media:read'))
    const doc = generateLlmsDoc()
    assert.match(doc, /blueprint\/macro.*blueprint:apply/)
    assert.doesNotMatch(doc, /sites:write/)
  })
})
