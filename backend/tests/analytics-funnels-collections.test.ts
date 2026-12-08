import test from 'node:test'
import assert from 'node:assert/strict'
import { Hono } from 'hono'
import { InMemoryAnalyticsStore } from '../src/cms/analytics/analytics-store.js'
import { createAnalyticsPublicRouter } from '../src/routes/cms-analytics-public.js'
import { createAnalyticsAdminRouter } from '../src/routes/cms-analytics-admin.js'
import { createApiCollectionsRouter } from '../src/routes/cms-api-collections.js'
import { createApiCollectionService, InMemoryApiCollectionStore } from '../src/cms/api-collections/api-collection-service.js'
import { InMemoryAnalyticsFunnelStore } from '../src/cms/analytics/analytics-funnel-store.js'

const sites:any={findBySlug:async()=>({id:'s1',slug:'demo'})}
test('analytics funnels and UTM plus saved API collections routes',async()=>{
 const analytics=new InMemoryAnalyticsStore(),app=new Hono(); let res: Response
 app.route('/',createAnalyticsPublicRouter({analytics,sites})); app.route('/',createAnalyticsAdminRouter({analytics,analyticsFunnels:new InMemoryAnalyticsFunnelStore(),sites})); app.route('/',createApiCollectionsRouter({sites,collections:createApiCollectionService(new InMemoryApiCollectionStore())}))
 await app.request('/api/v1/render/demo/collect',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({type:'event',path:'/signup',eventName:'signup',utmSource:'newsletter'})})
 await app.request('/api/v1/render/demo/collect',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({type:'pageview',path:'/signup',utmSource:'newsletter'})})
 res=await app.request('/api/v1/admin/sites/demo/analytics/summary'); assert.equal((await res.json() as any).views,1)
 res=await app.request('/api/v1/admin/sites/demo/analytics/funnels'); assert.equal(res.status,200); assert.equal((await res.json() as any).items.length,0)
 res=await app.request('/api/v1/admin/sites/demo/analytics/utm'); assert.deepEqual((await res.json() as any).items,[{source:'newsletter',count:2}])
 res=await app.request('/api/v1/admin/sites/demo/analytics/funnels',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({name:'Signup',steps:['signup']})}); const saved=await res.json() as any; assert.equal(saved.counts[0],1); assert.equal(saved.name,'Signup')
 res=await app.request('/api/v1/admin/sites/demo/analytics/funnels'); assert.equal((await res.json() as any).items[0].id,saved.id)
 res=await app.request('/api/v1/admin/sites/demo/analytics/summary'); assert.equal((await res.json() as any).funnels[0].counts[0],1)
 res=await app.request('/api/v1/admin/sites/demo/api-collections',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({name:'Demo',requests:[{method:'GET'}]})}); assert.equal(res.status,201)
 const item=await res.json() as any
 res=await app.request('/api/v1/admin/sites/demo/api-collections'); assert.equal((await res.json() as any).items[0].id,item.id)
 res=await app.request(`/api/v1/admin/sites/demo/api-collections/${item.id}`,{method:'DELETE'}); assert.equal(res.status,200)
})
