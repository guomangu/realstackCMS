import test from 'node:test'
import assert from 'node:assert/strict'
import { Hono } from 'hono'
import { createCommerceAdminRouter } from '../src/routes/cms-commerce-admin.js'
import { createFormBranchingRouter } from '../src/routes/cms-form-branching.js'

const sites:any={findBySlug:async()=>({id:'s1',slug:'demo'})}
test('form branching, abandoned cart recovery and gift cards',async()=>{
 const cards:any[]=[];const commerce:any={listProducts:async()=>[],listOrders:async()=>[],listAbandonedCarts:async()=>[{id:'cart1'}],recoverAbandonedCart:async(_site:string,id:string)=>({id,recovered:true})}
 const loyalty={listGiftCards:async()=>cards,createGiftCard:async(siteId:string,code:string,balanceCents:number)=>{const card={siteId,code,balanceCents};cards.push(card);return card}}
 const store:any={findFormByUid:async()=>({id:'f1',uid:'contact',steps:[{id:'one'},{id:'pro',when:['kind','eq','pro']}]})},app=new Hono()
 app.route('/',createFormBranchingRouter({store,sites}));app.route('/',createCommerceAdminRouter({commerce,sites,giftCards:loyalty}))
 let res=await app.request('/api/v1/render/demo/forms/contact/evaluate-branching',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({answers:{kind:'pro'}})})
 assert.equal(res.status,200);assert.equal((await res.json() as any).visibleSteps.length,2)
 res=await app.request('/api/v1/admin/sites/demo/commerce/abandoned-carts');assert.equal((await res.json() as any).items.length,1)
 res=await app.request('/api/v1/admin/sites/demo/commerce/abandoned-carts/recover',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({cartId:'cart1'})});assert.equal(res.status,200)
 res=await app.request('/api/v1/admin/sites/demo/commerce/gift-cards',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({code:'GIFT-123',balanceCents:500})});assert.equal(res.status,201)
 res=await app.request('/api/v1/admin/sites/demo/commerce/gift-cards');assert.equal((await res.json() as any).items.length,1)
})
