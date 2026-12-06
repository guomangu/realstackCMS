import assert from 'node:assert/strict'
import { it } from 'node:test'
import { createMemoryStores } from './helpers/memory-stores.js'
import { createMemoryPresentationStores } from './helpers/memory-presentation-stores.js'
import { createMemoryCanvasStore } from '../src/cms/canvas/canvas-store.memory.js'
import { renderPageCanvas } from '../src/cms/canvas/page-canvas-render.js'
import { renderPageHtml } from '../src/cms/pages/ssr-html.js'

it('adds a home breadcrumb and renders global regions in semantic order',async()=>{
 const sites=createMemoryStores().sites,pres=createMemoryPresentationStores(),canvas=createMemoryCanvasStore(),site=await sites.create({slug:'v5-site',name:'Site V5',status:'published'})
 await canvas.saveRegion(site.id,null,{slug:'header',region:'header',name:'Header',tree:[{type:'ui.heading_text',props:{text:'Header <safe>'}}]})
 await canvas.saveRegion(site.id,null,{slug:'footer',region:'footer',name:'Footer',tree:[{type:'ui.heading_text',props:{text:'Footer & safe'}}]})
 const result=await renderPageCanvas({store:canvas,siteId:site.id,path:'/articles/article-1',routeParams:{slug:'article-1'},views:pres.views,docs:()=>({} as any)})
 assert.deepEqual(result.breadcrumbs,[{label:'Accueil',path:'/'},{label:'articles',path:'/articles'},{label:'article-1',path:'/articles/article-1'}])
 const html=renderPageHtml({rendered:{site,path:'/articles/article-1',page:null,entity:null,routeParams:{},views:[],viewsData:{},cardTemplates:[],seo:{},etag:'',resolvedTree:[],globalRegions:result.globalRegions,breadcrumbs:result.breadcrumbs} as any,locale:'fr',payload:{}})
 const header=html.indexOf('Header &lt;safe&gt;'), main=html.indexOf('<main>'), nav=html.indexOf('<nav aria-label="Fil d\'Ariane">'), footer=html.indexOf('Footer &amp; safe'), close=html.indexOf('</main>')
 assert.ok(header>=0&&header<main);assert.ok(nav>main);assert.ok(html.includes('href="/s/v5-site"')&&html.includes('Accueil</a>'));assert.ok(html.includes('articles</a>'));assert.ok(footer>close)
 const encoded=await renderPageCanvas({store:canvas,siteId:site.id,path:'/articles/a%26b',routeParams:{},views:pres.views,docs:()=>({} as any)});assert.equal(encoded.breadcrumbs[2].label,'a&b')
})
