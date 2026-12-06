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
import { renderPageCanvas } from '../src/cms/canvas/page-canvas-render.js'
import { renderCanvasNodes } from '../src/cms/pages/ssr-canvas-html.js'

it('previews Canvas queries, preserves sort/filter props, emits Pathauto sitemap URLs and safe media',async()=>{
 const s=createMemoryStores(),p=createMemoryPresentationStores(),ai=createMemoryAiStores(),d=createMemoryDocStore(),cache=createMemoryTagCache(),canvas=createMemoryCanvasStore(),taxonomies=createMemoryTaxonomyStore()
 const registry=createSchemaRegistry({load:createSchemaLoader(s.sites,s.entities)}),schemaService=createSchemaService({entities:s.entities,fields:s.fields,registry}),service=createDocumentService({store:d,registry,tagCache:cache,aliases:p.aliases})
 const site=await s.sites.create({slug:'canvas-v3',name:'Canvas V3',status:'published'}),cms=createCmsContext({sites:s.sites,entities:s.entities,fields:s.fields,registry,schemaService,docStore:d,documents:service,tagCache:cache,cards:p.cards,views:p.views,pages:p.pages,aliases:p.aliases,audit:ai.audit,canvas,components:{listBySite:async()=>[]} as any})
 await applyRecipe({...cms,taxonomies},site.slug,'blog-carousel')
 const preview=async(_id:string,_props:Record<string,unknown>)=>[{url:'/articles/article-1'}]
 const app=createApp({canvas:{sites:s.sites,store:canvas,preview},render:{sites:s.sites,pages:p.pages,aliases:p.aliases,views:p.views,cards:p.cards,registry,documents:(id,u)=>service.documents(id,u),service,canvas}})
 const qp=await app.request(`/api/v1/admin/sites/${site.slug}/canvas/query-preview`,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({entityUid:'article'})});assert.equal(qp.status,200);assert.equal((await qp.json() as any).items[0].url,'/articles/article-1')
 const rendered=await renderPageCanvas({store:canvas,siteId:site.id,tree:[{type:'VisualQueryList',props:{entityUid:'article',sort:'title:desc',exposedFilters:['category']},slots:{itemTemplate:[{type:'ContentCard',props:{title:{source:'loop_item',path:'title'}}}]}}],path:'/',routeParams:{},views:p.views,registry,docs:(id)=>service.documents(site.id,id)})
 const query=rendered.resolvedTree[0];assert.deepEqual(query.resolvedProps.exposedFilters,['category']);assert.equal(query.resolvedProps.sort,'title:desc');assert.deepEqual(query.slots.items.map(x=>x.resolvedProps.title),['À la une','Tests','Guides','Actualités'])
 const sitemap=await app.request(`/api/v1/render/${site.slug}/sitemap.xml`);assert.equal(sitemap.status,200);assert.ok((await sitemap.text()).includes('/articles/article-1'))
 const html=renderCanvasNodes([{type:'ContentCard',component:'ContentCard',resolvedProps:{image:'https://img.example/a.png',alt:'cover'},props:{},slots:{},children:[]},{type:'MediaBanner',component:'MediaBanner',resolvedProps:{mediaUrl:'javascript:alert(1)'},props:{},slots:{},children:[]} ] as any)
 assert.ok(html.includes('<img src="https://img.example/a.png" alt="cover" loading="lazy"/>'));assert.ok(!html.includes('javascript:'));assert.ok(!html.includes('<img src="javascript:'))
})
