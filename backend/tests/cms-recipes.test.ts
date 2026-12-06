import assert from 'node:assert/strict'
import { it } from 'node:test'
import { createApp } from '../src/app.js'
import { createSchemaLoader } from '../src/cms/admin/schema-loader.js'
import { createSchemaService } from '../src/cms/admin/schema-service.js'
import { createSchemaRegistry } from '../src/cms/registry/schema-registry.js'
import { createDocumentService } from '../src/cms/documents/document-service.js'
import { createMemoryTagCache } from '../src/cms/cache/tag-cache.js'
import { createMemoryTaxonomyStore } from '../src/cms/canvas/taxonomy-store.js'
import { createMemoryCanvasStore } from '../src/cms/canvas/canvas-store.memory.js'
import { createMemoryStores } from './helpers/memory-stores.js'
import { createMemoryDocStore } from './helpers/memory-doc-store.js'
import { createMemoryPresentationStores } from './helpers/memory-presentation-stores.js'
import { createMemoryAiStores } from './helpers/memory-ai-stores.js'
import { applyRecipe } from '../src/cms/canvas/recipes.js'
import { resolvePath } from '../src/cms/pages/page-renderer.js'
import { createSsrRouter } from '../src/routes/cms-ssr.js'
import { callMcpTool } from '../src/mcp/cms-mcp-tools.js'
import { createCmsContext } from '../src/cms/cms-context.js'
import { FieldInputSchema } from '../src/cms/admin/admin-schemas.js'
import { SYSTEM_FIELDS } from '../src/cms/registry/registry.types.js'
import { RECIPE_CATALOG } from '../src/cms/canvas/recipe-catalog.js'
import { BlueprintRequestSchema } from '../src/cms/ai/blueprint.schema.js'
import { exportBlueprint } from '../src/cms/ai/snapshot-service.js'

it('lists and applies recipes idempotently; renders blog canvas and exposes MCP', async () => {
 const stores=createMemoryStores(), pres=createMemoryPresentationStores(), ai=createMemoryAiStores(), cache=createMemoryTagCache(), docStore=createMemoryDocStore(), canvas=createMemoryCanvasStore(), taxonomies=createMemoryTaxonomyStore()
 const registry=createSchemaRegistry({load:createSchemaLoader(stores.sites,stores.entities)}), schemaService=createSchemaService({entities:stores.entities,fields:stores.fields,registry})
 const documents=createDocumentService({store:docStore,registry,tagCache:cache,aliases:pres.aliases})
 const site=await stores.sites.create({slug:'recipes',name:'Recipes',status:'published'})
 for(const recipe of RECIPE_CATALOG) for(const field of recipe.fields){FieldInputSchema.parse(field);assert.ok(!SYSTEM_FIELDS.includes(field.name as never))}
 const cms=createCmsContext({sites:stores.sites,entities:stores.entities,fields:stores.fields,registry,schemaService,docStore,documents,tagCache:cache,cards:pres.cards,views:pres.views,pages:pres.pages,aliases:pres.aliases,audit:ai.audit,canvas,components:{listBySite:async()=>[]} as any})
 const app=createApp({authorizer:cms.authorizer,recipes:{cms,sites:stores.sites,taxonomies},render:{sites:stores.sites,pages:pres.pages,aliases:pres.aliases,views:pres.views,cards:pres.cards,registry,documents:(s,u)=>documents.documents(s,u),service:documents,canvas},ssr:{sites:stores.sites,pages:pres.pages,aliases:pres.aliases,views:pres.views,cards:pres.cards,registry,documents:(s,u)=>documents.documents(s,u),service:documents,canvas,tagCache:cache}})
 assert.equal((await app.request('/api/v1/admin/recipes')).status,200)
 const response=await app.request(`/api/v1/admin/sites/${site.slug}/recipes/blog-carousel/apply`,{method:'POST'}); assert.equal(response.status,200); const first:any=await response.json()
 const blueprint=await exportBlueprint({...cms,snapshots:ai.snapshots,taxonomies},site.id); BlueprintRequestSchema.parse({dryRun:true,blueprint})
 const second=await applyRecipe({...cms,taxonomies},site.slug,'blog-carousel')
 const articleCard=await pres.cards.findByUid(site.id,'card-article'); assert.ok(articleCard?.slots.header?.length); assert.ok(articleCard?.slots.body?.length)
 assert.equal(first.created.terms,3); assert.equal(first.created.documents,4); assert.equal(second.created.terms+second.created.documents+second.created.pages+second.created.regions,0)
 const missing=await app.request(`/api/v1/admin/sites/${site.slug}/recipes/nope/apply`,{method:'POST'}); assert.equal(missing.status,404)
 const result=await resolvePath({sites:stores.sites,pages:pres.pages,aliases:pres.aliases,views:pres.views,cards:pres.cards,registry,documents:(s,u)=>documents.documents(s,u),canvas},site.slug,'/')
 const [carousel]=result.resolvedTree!; assert.equal(carousel.component,'HorizontalCarousel'); const [query]=carousel.slots.items; assert.equal(query.component,'VisualQueryList'); assert.equal(query.slots.items.length,4); assert.equal(new Set(query.slots.items.map(x=>x.resolvedProps.title)).size,4); assert.ok(query.slots.items.some(x=>x.resolvedProps.href==='/articles/article-4')); assert.ok(result.globalRegions!.header.length>=1)
 const ssr=createSsrRouter({sites:stores.sites,pages:pres.pages,aliases:pres.aliases,views:pres.views,cards:pres.cards,registry,documents:(s,u)=>documents.documents(s,u),service:documents,canvas,tagCache:cache}); const html=await ssr.request('/s/recipes'); assert.equal(html.status,200); const htmlText=await html.text(); assert.match(htmlText,/<html/i); assert.ok(htmlText.includes('href="/s/recipes/articles/article-4"'))
 const mcp:any={sites:stores.sites,registry,cards:pres.cards,views:pres.views,pages:pres.pages,docStore,entities:stores.entities,fields:stores.fields,snapshots:ai.snapshots,audit:ai.audit,tagCache:cache,canvas,taxonomies, ...cms}
 assert.equal((await callMcpTool(mcp,'cms_apply_recipe',{siteSlug:site.slug,recipeId:'directory-geo'})).recipeId,'directory-geo')
})
