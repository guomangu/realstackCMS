import { assert, describe, it, createApp, createEventBus, generateSdk, pascalCase, isPreviewEvent, createCmsContext, SiteSchema, createMemoryStores, fakeSchema } from './cms-sdk-realtime.support.js'
describe('générateur de SDK TypeScript', () => {
  it('pascalCase convertit les uid', () => {
    assert.equal(pascalCase('blog_post'), 'BlogPost')
    assert.equal(pascalCase('article'), 'Article')
  })

  it('génère interfaces par entité + client fetch compatible Web/Expo', () => {
    const sdk = generateSdk('demo', fakeSchema)
    assert.match(sdk, /export interface BlogPostData/)
    assert.match(sdk, /"title"\?: string/)
    assert.match(sdk, /"cover"\?: string \| null/)
    assert.match(sdk, /"location"\?: \{ lat: number; lng: number \} \| null/)
    assert.match(sdk, /export type BlogPost = DocumentEnvelope<BlogPostData>/)
    assert.match(sdk, /export function createCmsClient\(opts: CmsClientOptions\)/)
    assert.match(sdk, /fetch\(opts\.baseUrl \+ path/)
    assert.match(sdk, /\/api\/v1\/cms\//)
    assert.match(sdk, /\/api\/v1\/render\//)
    // pas de dépendance externe : uniquement fetch + types
    assert.doesNotMatch(sdk, /require\(|from 'react/)
  })

  it('génère des unions enum littérales et les types component/blocks', () => {
    const schema: SiteSchema = {
      ...fakeSchema,
      entityTypes: [{
        ...fakeSchema.entityTypes[0]!,
        fields: [
          { ...fakeSchema.entityTypes[0]!.fields[0]!, name: 'status', fieldType: 'enum', validationRules: { enumValues: ['draft', 'published'] } },
          { ...fakeSchema.entityTypes[0]!.fields[0]!, name: 'emptyStatus', fieldType: 'enum', validationRules: { enumValues: [] } },
          { ...fakeSchema.entityTypes[0]!.fields[0]!, name: 'missingStatus', fieldType: 'enum', validationRules: {} },
          { ...fakeSchema.entityTypes[0]!.fields[0]!, name: 'metadata', fieldType: 'component' },
          { ...fakeSchema.entityTypes[0]!.fields[0]!, name: 'sections', fieldType: 'blocks' },
        ],
      }],
    }
    const sdk = generateSdk('demo', schema)
    assert.match(sdk, /"status"\?: "draft" \| "published"/)
    assert.match(sdk, /"emptyStatus"\?: string/)
    assert.match(sdk, /"missingStatus"\?: string/)
    assert.match(sdk, /"metadata"\?: Record<string, unknown>/)
    assert.match(sdk, /"sections"\?: Array<Record<string, unknown>>/)
  })

  it('GET /api/v1/ai/sdk/:siteSlug renvoie le SDK (404 si site inconnu)', async () => {
    const m = createMemoryStores()
    const cms = createCmsContext({ sites: m.sites, entities: m.entities, fields: m.fields })
    await m.sites.create({ slug: 'demo', name: 'Démo' })
    await cms.schemaService.createEntity((await m.sites.findBySlug('demo'))!.id, { uid: 'article', displayName: 'Article', singularName: 'article', pluralName: 'articles' }, [
      { name: 'title', label: 'Titre', fieldType: 'string' },
    ] as never)
    const app = createApp({ ai: { ...cms } })
    const res = await app.request('/api/v1/ai/sdk/demo')
    assert.equal(res.status, 200)
    assert.match(res.headers.get('content-type') ?? '', /typescript/)
    const body = await res.text()
    assert.match(body, /export interface ArticleData/)
    assert.match(body, /createCmsClient/)
    assert.equal((await app.request('/api/v1/ai/sdk/inconnu')).status, 404)
  })
})
