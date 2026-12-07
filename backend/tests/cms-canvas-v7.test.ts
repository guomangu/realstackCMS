import assert from 'node:assert/strict'
import { it } from 'node:test'
import { createApp } from '../src/app.js'
import { createSchemaLoader } from '../src/cms/admin/schema-loader.js'
import { createSchemaService } from '../src/cms/admin/schema-service.js'
import { createSchemaRegistry } from '../src/cms/registry/schema-registry.js'
import { createDocumentService } from '../src/cms/documents/document-service.js'
import { createMemoryTagCache } from '../src/cms/cache/tag-cache.js'
import { createMemoryStores } from './helpers/memory-stores.js'
import { createMemoryDocStore } from './helpers/memory-doc-store.js'
import { createMemoryPresentationStores } from './helpers/memory-presentation-stores.js'
import { createMemoryAiStores } from './helpers/memory-ai-stores.js'
import { createMemoryCanvasStore } from '../src/cms/canvas/canvas-store.memory.js'
import { createMemoryTaxonomyStore } from '../src/cms/canvas/taxonomy-store.js'
import { createCmsContext } from '../src/cms/cms-context.js'
import { applyRecipe } from '../src/cms/canvas/recipes.js'
import { callMcpTool } from '../src/mcp/cms-mcp-tools.js'
import { renderPageCanvas } from '../src/cms/canvas/page-canvas-render.js'

it('audits broken/Pathauto links via REST and MCP; merges partial region patches',async()=>{
 const s=createMemoryStores(),p=createMemoryPresentationStores(),ai=createMemoryAiStores(),store=createMemoryDocStore(),cache=createMemoryTagCache(),canvas=createMemoryCanvasStore(),taxonomies=createMemoryTaxonomyStore()
 const registry=createSchemaRegistry({load:createSchemaLoader(s.sites,s.entities)}),schemaService=createSchemaService({entities:s.entities,fields:s.fields,registry}),service=createDocumentService({store,registry,tagCache:cache,aliases:p.aliases})
 const site=await s.sites.create({slug:'v7-site',name:'V7 Site',status:'published'}),cms=createCmsContext({sites:s.sites,entities:s.entities,fields:s.fields,registry,schemaService,docStore:store,documents:service,tagCache:cache,cards:p.cards,views:p.views,pages:p.pages,aliases:p.aliases,audit:ai.audit,canvas,components:{listBySite:async()=>[]} as any})
 await applyRecipe({...cms,taxonomies},site.slug,'blog-carousel')
 const home=(await p.pages.listBySite(site.id)).find(x=>x.path==='/')!;await p.pages.upsert(site.id,home.id,{...home,tree:[{type:'CtaButton',props:{href:'/missing'}},{type:'ContentCard',props:{href:'/articles/article-1'}}]})
 const app=createApp({auditLinks:{sites:s.sites,registry,pages:p.pages,service},canvas:{sites:s.sites,store:canvas}}),response=await app.request(`/api/v1/admin/sites/${site.slug}/audit/links`);assert.equal(response.status,200)
 const report=await response.json() as any;assert.ok(report.issues.some((x:any)=>x.target==='/missing'));assert.ok(!report.issues.some((x:any)=>x.target==='/articles/article-1'))
 const mcp:any={...cms,taxonomies,snapshots:ai.snapshots};const mcpReport=await callMcpTool(mcp,'cms_audit_links',{siteSlug:site.slug});assert.ok((mcpReport as any).issues.some((x:any)=>x.target==='/missing'))
 const region=await canvas.saveRegion(site.id,null,{slug:'footer',name:'Footer',region:'footer',enabled:true,tree:[{type:'ui.heading_text',props:{text:'Footer'}}]})
 await app.request(`/api/v1/admin/sites/${site.slug}/regions/${region.id}`,{method:'PATCH',headers:{'content-type':'application/json'},body:JSON.stringify({visibilityRules:{includePaths:['/articles']}})})
 let saved=(await canvas.listRegions(site.id)).find(x=>x.id===region.id)!;assert.equal(saved.name,'Footer');assert.equal(saved.region,'footer');assert.equal(saved.enabled,true);assert.deepEqual(saved.tree,region.tree);assert.deepEqual(saved.visibilityRules,{includePaths:['/articles']})
 const child=await renderPageCanvas({store:canvas,siteId:site.id,path:'/articles/article-1',routeParams:{},views:p.views,docs:uid=>service.documents(site.id,uid)});assert.equal(child.globalRegions.footer.length,1)
 const homeRender=await renderPageCanvas({store:canvas,siteId:site.id,path:'/',routeParams:{},views:p.views,docs:uid=>service.documents(site.id,uid)});assert.equal(homeRender.globalRegions.footer.length,0)
 const invalid=await app.request(`/api/v1/admin/sites/${site.slug}/regions/${region.id}`,{method:'PATCH',headers:{'content-type':'application/json'},body:JSON.stringify({visibilityRules:{includePaths:['articles']}})});assert.equal(invalid.status,400)
 await app.request(`/api/v1/admin/sites/${site.slug}/regions/${region.id}`,{method:'PATCH',headers:{'content-type':'application/json'},body:JSON.stringify({tree:[{type:'ui.badge_chip'}]})});saved=(await canvas.listRegions(site.id)).find(x=>x.id===region.id)!;assert.equal(saved.name,'Footer');assert.deepEqual(saved.visibilityRules,{includePaths:['/articles']})
})
