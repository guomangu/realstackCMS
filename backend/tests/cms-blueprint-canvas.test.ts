import assert from 'node:assert/strict'
import { it } from 'node:test'
import { createMemoryStores } from './helpers/memory-stores.js'
import { createMemoryPresentationStores } from './helpers/memory-presentation-stores.js'
import { createMemoryDocStore } from './helpers/memory-doc-store.js'
import { createMemoryAiStores } from './helpers/memory-ai-stores.js'
import { createMemoryTaxonomyStore } from '../src/cms/canvas/taxonomy-store.js'
import { createMemoryCanvasStore } from '../src/cms/canvas/canvas-store.memory.js'
import { createSchemaRegistry } from '../src/cms/registry/schema-registry.js'
import { createSchemaService } from '../src/cms/admin/schema-service.js'
import { createSchemaLoader } from '../src/cms/admin/schema-loader.js'
import { exportSite } from '../src/cms/ai/blueprint-export.js'
import { applyBlueprint } from '../src/cms/ai/blueprint-applier.js'

it('round-trips entity paths, Canvas trees, global regions and taxonomy terms', async () => {
 const stores=createMemoryStores(), pres=createMemoryPresentationStores(), ai=createMemoryAiStores(), taxonomies=createMemoryTaxonomyStore(), canvas=createMemoryCanvasStore(), docStore=createMemoryDocStore()
 const registry=createSchemaRegistry({load:createSchemaLoader(stores.sites,stores.entities)}), schemaService=createSchemaService({entities:stores.entities,fields:stores.fields,registry})
 const source=await stores.sites.create({slug:'blueprint-source',name:'Blueprint source',status:'published'})
 await schemaService.createEntity(source.id,{uid:'article',displayName:'Article',singularName:'Article',pluralName:'Articles',slugField:'slug',pathPattern:'/articles/:slug'},[{name:'title',label:'Title',fieldType:'string'}])
 await pres.pages.upsert(source.id,null,{slug:'home',path:'/',title:'Home',status:'published',tree:[{type:'HorizontalCarousel',slots:{items:[{type:'VisualQueryList'}]}}]})
 const tax=await taxonomies.create(source.id,{uid:'categories',name:'Categories'}); await taxonomies.addTerm(source.id,tax.id,{slug:'guides',name:'Guides'})
 await canvas.saveRegion(source.id,null,{slug:'header',region:'header',name:'Header',enabled:true,tree:[{type:'ui.badge_chip',props:{text:'News'}}]})
 const deps:any={sites:stores.sites,entities:stores.entities,fields:stores.fields,cards:pres.cards,views:pres.views,pages:pres.pages,docStore,registry,components:undefined,canvas,taxonomies,snapshots:ai.snapshots,audit:ai.audit}
 const blueprint=await exportSite(deps,source.id)
 assert.equal(blueprint.entityTypes[0].pathPattern,'/articles/:slug'); assert.equal(blueprint.pages[0].tree?.[0].type,'HorizontalCarousel'); assert.equal(blueprint.globalRegions?.[0].slug,'header'); assert.equal(blueprint.taxonomies?.[0].terms?.[0].slug,'guides')
 blueprint.site.slug='blueprint-copy'; blueprint.site.name='Blueprint copy'
 await applyBlueprint(deps,{blueprint,dryRun:false,strategy:'upsert'}, {type:'user',id:'tester',scopes:['*']})
 const copy=await stores.sites.findBySlug('blueprint-copy'); assert.ok(copy)
 const output=await exportSite(deps,copy!.id)
 assert.equal(output.entityTypes[0].pathPattern,'/articles/:slug'); assert.equal(output.pages[0].tree?.[0].type,'HorizontalCarousel'); assert.equal(output.globalRegions?.[0].slug,'header'); assert.equal(output.taxonomies?.[0].terms?.[0].slug,'guides')
})
