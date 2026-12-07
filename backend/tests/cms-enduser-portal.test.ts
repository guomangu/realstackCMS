import { test } from 'node:test'
import { strict as assert } from 'node:assert'
import { Hono } from 'hono'
import { createMemoryEndUserStore } from '../src/cms/auth/end-user-store.memory.js'
import { createTestHasher } from '../src/cms/auth/password-hasher.js'
import { createEndUsersRouter } from '../src/routes/cms-end-users.js'
import { createFormsRouter } from '../src/cms/plugins/builtin/forms/forms-routes.js'
import { createMemoryFormStore } from '../src/cms/plugins/builtin/forms/forms-store.js'
import { createMemoryStores } from './helpers/memory-stores.js'
import { createMemoryPresentationStores } from './helpers/memory-presentation-stores.js'
import { createMemoryDocStore } from './helpers/memory-doc-store.js'
import { createMemoryAiStores } from './helpers/memory-ai-stores.js'
import { createMemoryCanvasStore } from '../src/cms/canvas/canvas-store.memory.js'
import { createMemoryTaxonomyStore } from '../src/cms/canvas/taxonomy-store.js'
import { createMemoryTagCache } from '../src/cms/cache/tag-cache.js'
import { createSchemaRegistry } from '../src/cms/registry/schema-registry.js'
import { createSchemaLoader } from '../src/cms/admin/schema-loader.js'
import { createSchemaService } from '../src/cms/admin/schema-service.js'
import { createDocumentService } from '../src/cms/documents/document-service.js'
import { createCmsContext } from '../src/cms/cms-context.js'
import { applyRecipe } from '../src/cms/canvas/recipes.js'
test('end-user ownership, portal, bulk publishing, and comment recipe', async () => {
  const stores=createMemoryStores(),pres=createMemoryPresentationStores(),ai=createMemoryAiStores(),cache=createMemoryTagCache(),docStore=createMemoryDocStore(),canvas=createMemoryCanvasStore(),taxonomies=createMemoryTaxonomyStore(),forms=createMemoryFormStore(),users=createMemoryEndUserStore(),secret='jwt-test-secret'
  const registry=createSchemaRegistry({load:createSchemaLoader(stores.sites,stores.entities)}),schemaService=createSchemaService({entities:stores.entities,fields:stores.fields,registry}),documents=createDocumentService({store:docStore,registry,tagCache:cache,aliases:pres.aliases})
  const site=await stores.sites.create({slug:'portal',name:'Portal',status:'published'}),cms=createCmsContext({sites:stores.sites,entities:stores.entities,fields:stores.fields,registry,schemaService,docStore,documents,tagCache:cache,cards:pres.cards,views:pres.views,pages:pres.pages,aliases:pres.aliases,canvas,audit:ai.audit,endUsers:users,components:{listBySite:async()=>[]} as never})
  await applyRecipe({...cms,taxonomies,forms},site.slug,'social-community'); assert.ok(await stores.entities.findByUid(site.id,'comment')); assert.ok(await forms.findFormByUid(site.id,'ajouter-commentaire'))
  await forms.upsertForm({siteId:site.id,uid:'owned',name:'Owned',entityUid:'post',fields:[{name:'title',label:'Title',type:'text',required:true},{name:'body',label:'Body',type:'textarea',required:true}],accessPolicy:{submitRole:'authenticated',editOwn:true},moderationEnabled:true,contentMapping:{enabled:true,mode:'create',targetStatus:'published',entityUid:'post',fields:{title:'title',body:'body'}}})
  const app=new Hono(); app.route('/',createEndUsersRouter({sites:stores.sites,users,hasher:createTestHasher(),secret})); app.route('/',createFormsRouter({sites:stores.sites,store:forms,documents:{documents:(s,u)=>documents.documents(s,u)},endUsers:users,endUserSecret:secret}))
  const register=await app.request('/api/v1/public/portal/auth/register',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({email:'member@example.test',password:'password123'})}), account=await register.json() as {user:{id:string;passwordHash?:string};jwt:string}; assert.equal(register.status,201); assert.equal(account.user.passwordHash,undefined)
  const login=await app.request('/api/v1/public/portal/auth/login',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({email:'member@example.test',password:'password123'})}), session=await login.json() as {jwt:string}
  const hdr={authorization:`Bearer ${session.jwt}`,'content-type':'application/json'}
  const me=await app.request('/api/v1/public/portal/auth/me',{headers:hdr}); assert.equal((await me.json() as {user:{passwordHash?:string}}).user.passwordHash,undefined)
  const submitted=await app.request('/api/v1/forms/portal/owned/submissions',{method:'POST',headers:hdr,body:JSON.stringify({data:{title:'Owned post',body:'Body'}})})
  const payload=await submitted.json() as {id:string}; assert.equal(submitted.status,201)
  const mine=await app.request('/api/v1/public/portal/submissions',{headers:hdr}); assert.equal((await mine.json() as {items:{id:string}[]}).items[0].id,payload.id)
  const patched=await app.request(`/api/v1/forms/portal/owned/submissions/${payload.id}`,{method:'PATCH',headers:hdr,body:JSON.stringify({data:{title:'Edited',body:'Updated'}})}); assert.equal(patched.status,200)
  const bulk=await app.request('/api/v1/admin/sites/portal/submissions/bulk-moderate',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({ids:[payload.id],status:'published'})}); assert.equal((await bulk.json() as {updatedCount:number}).updatedCount,1)
  assert.ok((await forms.findSubmissionById(payload.id))?.targetDocumentId)
})
