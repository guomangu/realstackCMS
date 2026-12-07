import assert from 'node:assert/strict'
import { it } from 'node:test'
import { createApp } from '../src/app.js'
import { createSchemaLoader } from '../src/cms/admin/schema-loader.js'
import { createSchemaService } from '../src/cms/admin/schema-service.js'
import { createSchemaRegistry } from '../src/cms/registry/schema-registry.js'
import { createDocumentService } from '../src/cms/documents/document-service.js'
import { createMemoryTagCache } from '../src/cms/cache/tag-cache.js'
import { createMemoryStores } from './helpers/memory-stores.js'
import { createMemoryPresentationStores } from './helpers/memory-presentation-stores.js'
import { createMemoryDocStore } from './helpers/memory-doc-store.js'
import { createMemoryAiStores } from './helpers/memory-ai-stores.js'
import { createMemoryDlqStore } from './helpers/memory-dlq-store.js'
import { createMemoryWebhookStore } from './helpers/memory-webhook-store.js'
import { createMemoryMediaStore } from './helpers/memory-media-store.js'

it('replays DLQ in batch, diffs snapshots, advertises presets, and transforms media preset',async()=>{
 const s=createMemoryStores(),p=createMemoryPresentationStores(),ai=createMemoryAiStores(),docs=createMemoryDocStore(),cache=createMemoryTagCache(),dlq=createMemoryDlqStore(),media=createMemoryMediaStore()
 const registry=createSchemaRegistry({load:createSchemaLoader(s.sites,s.entities)}),schemaService=createSchemaService({entities:s.entities,fields:s.fields,registry}),service=createDocumentService({store:docs,registry,tagCache:cache,aliases:p.aliases}),site=await s.sites.create({slug:'v8',name:'Wave 8',status:'published'})
 await schemaService.createEntity(site.id,{uid:'article',displayName:'Article',singularName:'Article',pluralName:'Articles'},[{name:'title',label:'Title',fieldType:'string'}])
 const prior={entityTypes:[],components:[],cardTemplates:[],views:[],pages:[]};const snap=await ai.snapshots.create({siteId:site.id,label:'before',payload:{blueprint:prior}})
 const snapDeps:any={sites:s.sites,registry,cards:p.cards,views:p.views,pages:p.pages,entities:s.entities,fields:s.fields,docStore:docs,snapshots:ai.snapshots,audit:ai.audit,tagCache:cache,components:{listBySite:async()=>[]}}
 const sent:any[]=[],enqueue=async(...args:any[])=>{sent.push(args)},hook=await dlq.record({siteId:site.id,kind:'webhook',refId:'hook',payload:{event:{type:'test'}},attempts:3})
 await dlq.record({siteId:site.id,kind:'job',refId:'job',payload:{queue:'jobs',name:'run',data:{x:1}},attempts:2})
 const record=await media.create({siteId:site.id,filename:'a.jpg',mimeType:'image/jpeg',sizeBytes:4,storageKey:'a.jpg',url:'/a.jpg'})
 const chain:any={metadata:async()=>({width:800,height:600}),extract(){return chain},resize(){return chain},blur(){return chain},toFormat(){return chain},toBuffer:async()=>({data:Buffer.from('webp'),info:{width:320,height:320}})}
 const storage={get:async()=>Buffer.from('raw'),put:async()=>{},delete:async()=>{}}
 const app=createApp({ai:{...snapDeps,sites:s.sites,entities:s.entities,fields:s.fields,schemaService,docStore:docs,documents:service,redirects:undefined} as any,adminWebhooks:{sites:s.sites,webhooks:createMemoryWebhookStore(),dlq,enqueue},media:{sites:s.sites,media,storage,sharpImpl:()=>chain}})
 const batch=await app.request(`/api/v1/admin/sites/${site.slug}/dlq/replay-all`,{method:'POST'});assert.equal(batch.status,200);assert.equal((await batch.json() as any).replayedCount,2);assert.equal(sent.length,2);assert.equal((await dlq.get(hook.id))?.status,'replayed')
 const diff=await app.request(`/api/v1/ai/snapshots/${snap.id}/diff`);assert.equal(diff.status,200);assert.ok((await diff.json() as any).diff.summary.delete>0);assert.equal((await app.request('/api/v1/ai/snapshots/missing/diff')).status,404)
 const caps=await (await app.request('/api/v1/ai/capabilities')).json() as any;assert.deepEqual(caps.transformPresets.map((x:any)=>x.id),['thumbnail','hero','webp'])
 const transformed=await app.request(`/api/v1/media/a.jpg?preset=thumbnail`);assert.equal(transformed.status,200);assert.equal(transformed.headers.get('content-type'),'image/webp');assert.ok(record.id)
})
