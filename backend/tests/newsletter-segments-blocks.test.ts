import test from 'node:test'
import assert from 'node:assert/strict'
import { Hono } from 'hono'
import { InMemoryCrmStore } from '../src/cms/crm/crm-store.js'
import { InMemoryEmailTemplateStore } from '../src/cms/emails/email-store.js'
import { createCrmAdminRouter } from '../src/routes/cms-crm-admin.js'
import { createEmailStudioRouter } from '../src/routes/cms-email-studio.js'
import { InMemoryCampaignDispatchStore } from '../src/cms/crm/audience-segment-service.js'
import { registerErrorHandlers } from '../src/lib/errors.js'

const sites:any={findBySlug:async()=>({id:'s1',slug:'demo'})}
test('newsletter segments, campaign dispatch and email block compilation',async()=>{
 const crm=new InMemoryCrmStore(),app=new Hono(),sent:string[]=[]
 await crm.subscribe({id:'c1',siteId:'s1',email:'one@example.test',tags:['weekly'],unsubscribeToken:'u1',status:'subscribed'})
 await crm.subscribe({id:'c2',siteId:'s1',email:'two@example.test',tags:['other'],unsubscribeToken:'u2',status:'subscribed'})
 const email={send:async(input:{to:string})=>{sent.push(input.to)}}
 app.route('/',createCrmAdminRouter({crm,dispatches:new InMemoryCampaignDispatchStore(),sites,email}));app.route('/',createEmailStudioRouter({store:new InMemoryEmailTemplateStore(),sites}))
 registerErrorHandlers(app)
 let res=await app.request('/api/v1/admin/sites/demo/crm/segments/preview',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({tag:'weekly'})})
 assert.equal(res.status,200);assert.equal((await res.json() as any).count,1)
 res=await app.request('/api/v1/admin/sites/demo/crm/campaigns',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({subject:'Weekly',bodyMarkdown:'Hello',segmentTag:'weekly'})})
 const campaign=await res.json() as any
 const dispatchBody=JSON.stringify({idempotencyKey:'dispatch-1',segment:{tags:['weekly']}})
 res=await app.request(`/api/v1/admin/sites/demo/crm/campaigns/${campaign.id}/dispatch`,{method:'POST',headers:{'content-type':'application/json'},body:dispatchBody})
 assert.equal(res.status,200);assert.equal((await res.json() as any).sent,1);assert.deepEqual(sent,['one@example.test'])
 res=await app.request(`/api/v1/admin/sites/demo/crm/campaigns/${campaign.id}/dispatch`,{method:'POST',headers:{'content-type':'application/json'},body:dispatchBody})
 assert.equal((await res.json() as any).duplicate,true);assert.deepEqual(sent,['one@example.test'])
 res=await app.request('/api/v1/admin/sites/demo/emails/compile-blocks',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({blocks:[{type:'hero',title:'Hi'},{type:'text',text:'News'}]})})
 assert.equal(res.status,200);assert.match((await res.json() as any).html,/<h1[\s\S]*>Hi<\/h1>[\s\S]*<p[\s\S]*>News<\/p>/)
 res=await app.request('/api/v1/admin/sites/demo/emails/compile-blocks',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({blocks:[{type:'cta',label:'Click',href:'javascript:alert(1)'}]})})
 assert.equal(res.status,400)
})
