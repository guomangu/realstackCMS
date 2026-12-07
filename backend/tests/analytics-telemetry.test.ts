import test from 'node:test'
import assert from 'node:assert/strict'
import { Hono } from 'hono'
import { InMemoryAnalyticsStore } from '../src/cms/analytics/analytics-store.js'
import { createAnalyticsPublicRouter } from '../src/routes/cms-analytics-public.js'
import { createAnalyticsAdminRouter } from '../src/routes/cms-analytics-admin.js'
const sites:any={findBySlug:async()=>({id:'s1',slug:'demo'})}
test('privacy analytics public and admin routes',async()=>{ const analytics=new InMemoryAnalyticsStore(),app=new Hono(); app.route('/',createAnalyticsPublicRouter({analytics,sites})); app.route('/',createAnalyticsAdminRouter({analytics,sites}));
 let res=await app.request('/api/v1/render/demo/collect',{method:'POST',headers:{'content-type':'application/json','x-forwarded-for':'203.0.113.1'},body:JSON.stringify({type:'pageview',path:'/home',referrer:'https://example.test/x',utmSource:'news'})}); assert.equal(res.status,202)
 await app.request('/api/v1/render/demo/collect',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({type:'event',path:'/home',eventName:'signup'})})
 res=await app.request('/api/v1/render/demo/popular-pages'); const pub=await res.json() as any; assert.deepEqual(pub.items,[{path:'/home',views:1}]); assert.equal(JSON.stringify(pub).includes('203.0.113.1'),false); assert.equal(JSON.stringify(pub).includes('example.test'),false)
 res=await app.request('/api/v1/admin/sites/demo/analytics/summary'); const sum=await res.json() as any; assert.equal(sum.pageviews,1); assert.equal(sum.visitors,1); assert.equal(sum.events,1); assert.equal(sum.topPages[0].path,'/home'); assert.equal(sum.topReferrers[0].host,'example.test')
 res=await app.request('/api/v1/admin/sites/demo/analytics/export?format=csv'); assert.match(await res.text(),/text|eventType|pageview/); res=await app.request('/api/v1/admin/sites/demo/analytics/export?format=json'); assert.equal(Array.isArray(await res.json()),true)
})
