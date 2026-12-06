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

it('generates Canvas from REST/MCP and serves RSS, JSON Feed, and SSR alternates',async()=>{
 const s=createMemoryStores(),p=createMemoryPresentationStores(),ai=createMemoryAiStores(),store=createMemoryDocStore(),cache=createMemoryTagCache(),canvas=createMemoryCanvasStore(),taxonomies=createMemoryTaxonomyStore()
 const registry=createSchemaRegistry({load:createSchemaLoader(s.sites,s.entities)}),schemaService=createSchemaService({entities:s.entities,fields:s.fields,registry}),service=createDocumentService({store,registry,tagCache:cache,aliases:p.aliases})
 const site=await s.sites.create({slug:'v6-site',name:'V6 Site',status:'published'}),cms=createCmsContext({sites:s.sites,entities:s.entities,fields:s.fields,registry,schemaService,docStore:store,documents:service,tagCache:cache,cards:p.cards,views:p.views,pages:p.pages,aliases:p.aliases,audit:ai.audit,canvas,components:{listBySite:async()=>[]} as any})
 await applyRecipe({...cms,taxonomies},site.slug,'blog-carousel')
 const render={sites:s.sites,pages:p.pages,aliases:p.aliases,views:p.views,cards:p.cards,registry,documents:(id:string,uid:string)=>service.documents(id,uid),service,canvas}
 const app=createApp({authorizer:cms.authorizer,canvas:{sites:s.sites,store:canvas,entities:s.entities},render,ssr:{...render,tagCache:cache}})
 const generated=await app.request(`/api/v1/admin/sites/${site.slug}/canvas/generate`,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({prompt:'Latest stories',entityUid:'article'})});assert.equal(generated.status,200);assert.equal(((await generated.json() as any).tree[1].slots.items[0].slots.itemTemplate[0].props.href.path),'url')
 const mcp:any={...cms,taxonomies,snapshots:ai.snapshots};const tree=await callMcpTool(mcp,'cms_generate_canvas_tree',{siteSlug:site.slug,prompt:'Hello'});assert.equal((tree as any).tree[0].type,'HeroBanner')
 const rss=await app.request(`/api/v1/render/${site.slug}/feed.xml`),json=await app.request(`/api/v1/render/${site.slug}/feed.json`);assert.equal(rss.headers.get('content-type'),'application/rss+xml; charset=utf-8');assert.ok((await rss.text()).includes('/articles/article-1'));assert.equal(json.headers.get('content-type'),'application/feed+json; charset=utf-8');assert.equal(JSON.parse(await json.text()).version,'https://jsonfeed.org/version/1.1')
 const html=await (await app.request(`/s/${site.slug}`)).text();assert.ok(html.includes('type="application/rss+xml"'));assert.ok(html.includes('type="application/feed+json"'))
})
