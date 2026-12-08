import test from 'node:test'
import assert from 'node:assert/strict'
import { Hono } from 'hono'
import { createApp } from '../src/app.js'
import { createAuthAdminRouter } from '../src/routes/cms-auth-admin.js'
import { createPublicRateLimiter } from '../src/routes/cms-public-rate-limit.js'
import { createCmsNotificationsRouter } from '../src/routes/cms-notifications.js'
import { createMemoryFormStore } from '../src/cms/plugins/builtin/forms/forms-store.js'
import { createFormsRouter } from '../src/cms/plugins/builtin/forms/forms-routes.js'

test('security headers and CORS are applied globally',async()=>{
 const app=createApp({corsOrigins:['https://studio.example.test']}),res=await app.request('/',{headers:{origin:'https://studio.example.test'}})
 assert.equal(res.headers.get('access-control-allow-origin'),'https://studio.example.test')
 assert.ok(res.headers.get('x-content-type-options'));assert.ok(res.headers.get('x-frame-options'));assert.ok(res.headers.get('content-security-policy'))
})
test('admin members are tenant scoped and sensitive fields are projected out',async()=>{
 let deleted='';const users:any={listMembersBySite:async(siteId:string)=>siteId==='s1'?[{id:'member-1',user:{id:'u',passwordHash:'hash',secret:'x'},tokenHash:'hidden'}]:[],deleteMember:async(id:string)=>{deleted=id}}
 const app=new Hono().route('/',createAuthAdminRouter({users,sites:{findBySlug:async(slug:string)=>slug==='site'?{id:'s1'}:slug==='other'?{id:'s2'}:null} as never}));app.onError((e,c)=>c.json({},(e as any).status??500))
 const listed=await app.request('/api/v1/admin/sites/site/members'),body=await listed.json() as any
 assert.equal(JSON.stringify(body).includes('hash'),false);assert.equal((await app.request('/api/v1/admin/sites/other/members/member-1',{method:'DELETE'})).status,404);assert.equal(deleted,'')
})
test('public endpoint throttling returns 429 after its configured budget',async()=>{
 const app=new Hono();app.use('/api/v1/*',createPublicRateLimiter(1));app.get('/api/v1/render/demo/data',c=>c.text('ok'))
 assert.equal((await app.request('/api/v1/render/demo/data')).status,200);assert.equal((await app.request('/api/v1/render/demo/data')).status,429)
})
test('notification pagination caps limits and form CSV neutralizes formulas',async()=>{
 let observed=0;const app=new Hono(),site={findBySlug:async()=>({id:'s',slug:'demo'})},store:any={listForRecipient:async(_s:string,_h:string,o:any)=>{observed=Math.max(observed,o.limit);return []},markRead:async()=>0}
 app.route('/',createCmsNotificationsRouter({sites:site as never,store,endUsers:{listUsers:async()=>[]} as never,endUserSecret:'x',events:{} as never}))
 await app.request('/api/v1/public/demo/notifications?handle=reader&limit=9000');assert.equal(observed,200)
 const forms=createMemoryFormStore(),form=await forms.upsertForm({siteId:'s',uid:'contact',name:'Contact',fields:[{name:'message',label:'Message',type:'text'}]})
 await forms.createSubmission({siteId:'s',formId:form.id,data:{message:'=1+1'}})
 const formApp=new Hono().route('/',createFormsRouter({store:forms,sites:site as never} as never)),csv=await formApp.request('/api/v1/admin/sites/demo/forms/contact/submissions/export')
 assert.equal(csv.status,200);assert.match(await csv.text(),/"'=1\+1"/)
})
