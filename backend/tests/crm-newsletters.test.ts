import test from 'node:test'
import assert from 'node:assert/strict'
import { Hono } from 'hono'
import { InMemoryCrmStore } from '../src/cms/crm/crm-store.js'
import { createCrmPublicRouter } from '../src/routes/cms-crm-public.js'
import { createCrmAdminRouter } from '../src/routes/cms-crm-admin.js'
import { InMemoryCampaignDispatchStore } from '../src/cms/crm/audience-segment-service.js'
const sites:any={findBySlug:async()=>({id:'s',slug:'news'})},sent:string[]=[]
test('newsletter subscriptions and segmented campaigns',async()=>{const crm=new InMemoryCrmStore(),app=new Hono();app.route('/',createCrmPublicRouter({crm,sites}));app.route('/',createCrmAdminRouter({crm,dispatches:new InMemoryCampaignDispatchStore(),sites,email:{send:async x=>{sent.push(x.to)}}}));
 let res=await app.request('/api/v1/render/news/newsletter/subscribe',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({email:'one@example.test',tags:['weekly']})});assert.equal(res.status,201);const token=(await res.json() as any).unsubscribeToken
 await app.request('/api/v1/render/news/newsletter/subscribe',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({email:'two@example.test',tags:['other']})})
 res=await app.request('/api/v1/admin/sites/news/crm/contacts?tag=weekly');assert.equal((await res.json() as any).items.length,1)
 res=await app.request('/api/v1/admin/sites/news/crm/campaigns',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({subject:'Weekly',bodyMarkdown:'Hello',segmentTag:'weekly'})});const campaign=await res.json() as any
 res=await app.request(`/api/v1/admin/sites/news/crm/campaigns/${campaign.id}/send`,{method:'POST'});assert.equal((await res.json() as any).sent,1);assert.deepEqual(sent,['one@example.test'])
 res=await app.request(`/api/v1/render/news/newsletter/unsubscribe?token=${token}`);assert.equal((await res.json() as any).unsubscribed,true);assert.equal((await crm.listContacts('s'))[0].status,'unsubscribed')
})
