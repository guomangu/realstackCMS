import { test } from 'node:test'
import { strict as assert } from 'node:assert'
import { Hono } from 'hono'
import { BUILTIN_COMPONENTS } from '../src/cms/canvas/builtin-components.js'
import { validateCanvasTree } from '../src/cms/canvas/canvas-validator.js'
import { renderCanvasNodes } from '../src/cms/pages/ssr-canvas-html.js'
import { applyRecipe } from '../src/cms/canvas/recipes.js'
import { createMemoryTaxonomyStore } from '../src/cms/canvas/taxonomy-store.js'
import { createMemoryCanvasStore } from '../src/cms/canvas/canvas-store.memory.js'
import { createSchemaLoader } from '../src/cms/admin/schema-loader.js'
import { createSchemaService } from '../src/cms/admin/schema-service.js'
import { createSchemaRegistry } from '../src/cms/registry/schema-registry.js'
import { createDocumentService } from '../src/cms/documents/document-service.js'
import { createMemoryTagCache } from '../src/cms/cache/tag-cache.js'
import { createMemoryFormStore } from '../src/cms/plugins/builtin/forms/forms-store.js'
import { createCmsRenderSearchRouter } from '../src/routes/cms-render-search.js'
import { createMemoryStores } from './helpers/memory-stores.js'
import { createMemoryDocStore } from './helpers/memory-doc-store.js'
import { createMemoryPresentationStores } from './helpers/memory-presentation-stores.js'
import { createMemoryAiStores } from './helpers/memory-ai-stores.js'
import { createCmsContext } from '../src/cms/cms-context.js'
import { createApp } from '../src/app.js'
import { allowAllAuthorizer } from '../src/cms/auth/authorizer.js'
test('native Canvas community components render and both starter recipes include their widgets', async () => {
  const tree:any[]=[{type:'ui.form_embed',props:{formUid:'form',title:'Sommaire'}},{type:'ui.reaction_bar',props:{entityUid:'post',docId:'1',likes:4}},{type:'ui.wiki_toc',props:{title:'Sommaire'}}]
  assert.deepEqual(validateCanvasTree(tree),[])
  const html=renderCanvasNodes(tree); assert.match(html,/data-form-uid="form"/); assert.match(html,/4 réactions/); assert.match(html,/Sommaire/)
  assert.ok(BUILTIN_COMPONENTS.some((c)=>c.uid==='ui.form_embed'))
  const stores=createMemoryStores(), pres=createMemoryPresentationStores(), ai=createMemoryAiStores(),cache=createMemoryTagCache(),docStore=createMemoryDocStore(),canvas=createMemoryCanvasStore(),taxonomies=createMemoryTaxonomyStore(),forms=createMemoryFormStore()
  const registry=createSchemaRegistry({load:createSchemaLoader(stores.sites,stores.entities)}),schemaService=createSchemaService({entities:stores.entities,fields:stores.fields,registry}),documents=createDocumentService({store:docStore,registry,tagCache:cache,aliases:pres.aliases})
  const site=await stores.sites.create({slug:'starter',name:'Starter',siteVariables:{logoUrl:'/logo.svg'}}),cms=createCmsContext({sites:stores.sites,entities:stores.entities,fields:stores.fields,registry,schemaService,docStore,documents,tagCache:cache,cards:pres.cards,views:pres.views,pages:pres.pages,aliases:pres.aliases,canvas,audit:ai.audit,components:{listBySite:async()=>[]} as never})
  await applyRecipe({...cms,taxonomies,forms},site.slug,'social-community'); let home=(await pres.pages.listBySite(site.id)).find(p=>p.path==='/')!; assert.ok(JSON.stringify(home.tree).includes('social-composer')); assert.deepEqual((await stores.sites.findById(site.id))?.siteVariables,{logoUrl:'/logo.svg',recipeId:'social-community'})
  await applyRecipe({...cms,taxonomies,forms},site.slug,'wiki-knowledge'); home=(await pres.pages.listBySite(site.id)).find(p=>p.path==='/')!; assert.ok(JSON.stringify(home.tree).includes('ui.wiki_toc')); assert.ok(JSON.stringify(home.tree).includes('ui.form_embed')); assert.deepEqual((await stores.sites.findById(site.id))?.siteVariables,{logoUrl:'/logo.svg'})
  const fullApp=createApp({cms,recipes:{cms,sites:stores.sites,taxonomies,forms},forms:{store:forms,documents:{documents:(siteId,entityUid)=>documents.documents(siteId,entityUid)}},authorizer:allowAllAuthorizer})
  const applied=await fullApp.request(`/api/v1/admin/sites/${site.slug}/recipes/wiki-knowledge/apply`,{method:'POST'}); assert.equal(applied.status,200)
  const publicForm=await fullApp.request(`/api/v1/forms/${site.slug}/proposer-edition`); assert.equal(publicForm.status,200)
  await schemaService.addField(site.id,'post',{name:'secret-note',label:'Private note',fieldType:'string',private:true,position:5})
  const api=documents.documents(site.id,'post'),actor={type:'system' as const,id:'test',scopes:['*']}
  await api.create({data:{title:'Un sujet',body:'Bienvenue dans un contenu public.','secret-note':'hiddenphrase'},slug:'body-hit',status:'published',locale:'fr'},actor)
  await api.create({data:{title:'draftphrase',body:'invisible'},slug:'draftphrase',status:'draft',locale:'fr'},actor)
  const app=new Hono(); app.route('/',createCmsRenderSearchRouter({sites:stores.sites,registry,service:documents} as never))
  const response=await app.request('/api/v1/render/starter/search?q=bienvenue'); const result=await response.json() as {items:{entityUid:string}[]}; assert.equal(response.status,200); assert.ok(result.items.some((x)=>x.entityUid==='post'))
  const ranked=await (await app.request('/api/v1/render/starter/search?q=bienvenue')).json() as {items:{slug:string;url:string}[]}; assert.equal(ranked.items[0]?.slug,'body-hit'); assert.equal(ranked.items[0]?.url,'/posts/body-hit')
  assert.equal(((await (await app.request('/api/v1/render/starter/search?q=draftphrase')).json()) as {total:number}).total,0)
  assert.equal(((await (await app.request('/api/v1/render/starter/search?q=hiddenphrase')).json()) as {total:number}).total,0)
})
