import assert from 'node:assert/strict'
import { it } from 'node:test'
import { createApp } from '../src/app.js'
import { createMemoryStores } from './helpers/memory-stores.js'
import { createMemoryCanvasStore } from '../src/cms/canvas/canvas-store.memory.js'
import { renderCanvasNodes } from '../src/cms/pages/ssr-canvas-html.js'
import type { ResolvedCanvasNode } from '../src/cms/canvas/canvas.types.js'

it('previews saved code components and safely renders container styles/scoped CSS',async()=>{
 const sites=createMemoryStores().sites, canvas=createMemoryCanvasStore(), site=await sites.create({slug:'code-preview',name:'Code preview'})
 await canvas.saveComponent(site.id,'custom.code',{codeTemplate:'<h1>{{title}}</h1>',scopedCss:'@import url(https://bad); .x { color:red; width:expression(alert(1)); }'})
 const app=createApp({canvas:{sites,store:canvas}}), base=`/api/v1/admin/sites/${site.slug}/canvas-components`
 const ok=await app.request(`${base}/custom.code/preview`,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({props:{title:'Hello <world>'}})})
 assert.equal(ok.status,200);const result=await ok.json() as any;assert.equal(result.html,'<h1>Hello &lt;world&gt;</h1>');assert.ok(!result.css.includes('@import'));assert.ok(!result.css.includes('expression('))
 assert.equal((await app.request(`${base}/missing/preview`,{method:'POST',headers:{'content-type':'application/json'},body:'{}'})).status,404)
 await canvas.saveComponent(site.id,'custom/e2e-banner',{codeTemplate:'<p>{{title}}</p>'})
 const encoded=`${base}/custom%2Fe2e-banner`, encodedPreview=await app.request(`${encoded}/preview`,{method:'POST',headers:{'content-type':'application/json'},body:'{}'})
 assert.equal(encodedPreview.status,200);assert.equal((await encodedPreview.json() as any).uid,'custom/e2e-banner')
 assert.equal((await app.request(encoded,{method:'DELETE'})).status,200)
 const node={type:'Grid',component:'Grid',resolvedProps:{padding:90,gap:-8,align:'center',scopedCss:'@import "x"; .bad { width:expression(alert(1)); }'},props:{},slots:{},children:[]} as unknown as ResolvedCanvasNode
 const html=renderCanvasNodes([node]);assert.ok(html.includes('style="padding:64px;gap:0px;align-items:center"'));assert.ok(!html.includes('@import'));assert.ok(!html.includes('expression('));assert.ok(html.includes('<style>'))
 const unsafe=renderCanvasNodes([{...node,component:'Stack',resolvedProps:{padding:'9px',gap:2,align:'center;color:red'}}]);assert.ok(!unsafe.includes('padding:9px'));assert.ok(!unsafe.includes('center;color:red'))
})
