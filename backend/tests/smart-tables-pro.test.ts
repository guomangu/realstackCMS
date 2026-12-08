import test from 'node:test'
import assert from 'node:assert/strict'
import { Hono } from 'hono'
import { SmartTableStore } from '../src/cms/smart-tables/smart-table-store.js'
import { createSmartTableRouter } from '../src/routes/cms-smart-table-routes.js'

test('smart table query and CSV export routes',async()=>{
 const store=new SmartTableStore(),sites:any={findBySlug:async(slug:string)=>({id:slug,slug})},app=new Hono()
 app.route('/',createSmartTableRouter({store,sites}))
 let res=await app.request('/api/v1/admin/sites/demo/tables',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({name:'Products',slug:'products',columns:['category','price']})})
 assert.equal(res.status,201);const table=await res.json() as any
 for(const [key,data] of [['one',{category:'books',price:5}],['two',{category:'games',price:9}]] as const) await app.request(`/api/v1/admin/sites/demo/tables/${table.id}/rows`,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({key,data})})
 res=await app.request(`/api/v1/admin/sites/demo/smart-tables/${table.id}/query`,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({filters:[{field:'category',op:'eq',value:'books'}]})})
 assert.equal(res.status,200);assert.equal((await res.json() as any).total,1)
 res=await app.request(`/api/v1/admin/sites/demo/smart-tables/${table.id}/export.csv`)
 assert.equal(res.status,200);assert.match(res.headers.get('content-type')||'',/text\/csv/);assert.match(await res.text(),/books/)
})
