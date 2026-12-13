import { test } from 'node:test'
import { strict as assert } from 'node:assert'
import { Hono } from 'hono'
import { applyRecipe } from '../src/cms/canvas/recipes.js'
import { createMemoryTaxonomyStore } from '../src/cms/canvas/taxonomy-store.js'
import { createMemoryCanvasStore } from '../src/cms/canvas/canvas-store.memory.js'
import { createSchemaLoader } from '../src/cms/admin/schema-loader.js'
import { createSchemaService } from '../src/cms/admin/schema-service.js'
import { createSchemaRegistry } from '../src/cms/registry/schema-registry.js'
import { createDocumentService } from '../src/cms/documents/document-service.js'
import { createMemoryTagCache } from '../src/cms/cache/tag-cache.js'
import { createMemoryFormStore } from '../src/cms/plugins/builtin/forms/forms-store.js'
import { createMemoryStores } from './helpers/memory-stores.js'
import { createMemoryDocStore } from './helpers/memory-doc-store.js'
import { createMemoryPresentationStores } from './helpers/memory-presentation-stores.js'
import { createMemoryAiStores } from './helpers/memory-ai-stores.js'
import { createCmsContext } from '../src/cms/cms-context.js'
import { createCmsDocumentsReactRouter } from '../src/routes/cms-documents-react.js'
import { createWikiTocRouter } from '../src/routes/cms-wiki-toc.js'
test('social and wiki recipes provision forms, samples, reactions, and wiki TOC', async () => {
  const stores=createMemoryStores(), pres=createMemoryPresentationStores(), ai=createMemoryAiStores(), cache=createMemoryTagCache(), docStore=createMemoryDocStore(), canvas=createMemoryCanvasStore(), taxonomies=createMemoryTaxonomyStore(), forms=createMemoryFormStore()
  const registry=createSchemaRegistry({load:createSchemaLoader(stores.sites,stores.entities)}), schemaService=createSchemaService({entities:stores.entities,fields:stores.fields,registry}), documents=createDocumentService({store:docStore,registry,tagCache:cache,aliases:pres.aliases})
  const site=await stores.sites.create({slug:'community',name:'Community',status:'published'}), cms=createCmsContext({sites:stores.sites,entities:stores.entities,fields:stores.fields,registry,schemaService,docStore,documents,tagCache:cache,cards:pres.cards,views:pres.views,pages:pres.pages,aliases:pres.aliases,canvas,audit:ai.audit,components:{listBySite:async()=>[]} as never})
  for (const recipe of ['social-community','wiki-knowledge']) { const result=await applyRecipe({...cms,taxonomies,forms},site.slug,recipe); assert.equal(result.created.documents,recipe==='social-community'?0:3); assert.equal(result.created.forms,recipe==='social-community'?2:1) }
  assert.equal(await documents.documents(site.id,'post').findOne('bienvenue',{status:'all'}),null)
  const actor={type:'system' as const,id:'test',scopes:['*']},post=await documents.documents(site.id,'post').create({data:{title:'Photo de test',body:'Une vraie publication.',likes:12},slug:'photo-test',status:'published',locale:'fr'},actor); await documents.documents(site.id,'post').publish(post.id,{},actor)
  const app=new Hono(); app.route('/',createCmsDocumentsReactRouter({sites:stores.sites,service:documents,tagCache:cache,events:cms.events})); app.route('/',createWikiTocRouter({sites:stores.sites,service:documents,taxonomies} as never))
  for (const [delta,expected] of [[1,13],[-1,12],[-1,11]] as const) { const res=await app.request(`/api/v1/cms/${site.slug}/post/${post.id}/react`,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({delta})}); assert.equal((await res.json() as {likes:number}).likes,expected) }
  for (let i=0;i<20;i++) await app.request(`/api/v1/cms/${site.slug}/post/${post.id}/react`,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({delta:-1})})
  assert.equal((await documents.documents(site.id,'post').findOne(post.id,{status:'all'}))?.data.likes,0)
  const toc=await app.request(`/api/v1/render/${site.slug}/wiki-toc`), body=await toc.json() as {sections:{slug:string;items:{title:string}[]}[]}; assert.equal(toc.status,200); assert.equal(body.sections.length,3); assert.ok(body.sections.some((s)=>s.items.some((i)=>i.title==='Bien démarrer')))
})
