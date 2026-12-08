import test from 'node:test'
import assert from 'node:assert/strict'
import { setup, blueprint, BOOTSTRAP } from './cms-ai-blueprint.support.js'

test('AI token-minimal docs and schema pack are compact and public',async()=>{
 const {app}=await setup(),llms=await app.request('/api/v1/ai/llms.txt'),text=await llms.text()
 assert.equal(llms.status,200);assert.match(llms.headers.get('content-type')||'',/text\/markdown; charset=utf-8/i);assert.ok(new TextEncoder().encode(text).length<8_000)
 const schema=await app.request('/api/v1/ai/schema-pack'),body=await schema.json() as any
 assert.equal(schema.status,200);assert.ok(body.fieldTypes.includes('string'));assert.ok(body.recipes.length);assert.ok(body.canvasBlocks.length);assert.ok(body.macroSchema.required.length)
})

test('macro blueprint applies a complex site once and returns a compact response',async()=>{
 const {app,stores}=await setup(),headers={authorization:`Bearer ${BOOTSTRAP}`,'content-type':'application/json'},dry=await app.request('/api/v1/ai/blueprint/macro',{method:'POST',headers,body:JSON.stringify({...blueprint(),dryRun:true,idempotencyKey:'macro-dry'})})
 assert.equal(dry.status,200);assert.equal((await stores.sites.listActive()).length,0)
 const response=await app.request('/api/v1/ai/blueprint/macro',{method:'POST',headers:{...headers,'Idempotency-Key':'macro-once'},body:JSON.stringify(blueprint())});assert.equal(response.status,201);const result=await response.json() as any
 assert.equal(result.applied,true);assert.equal(result.siteSlug,'ia-site');assert.ok(result.summary.created>=8);assert.equal('entityTypes' in result,false);assert.equal((await stores.sites.listActive()).length,1)
 const recipe=await app.request('/api/v1/ai/blueprint/macro',{method:'POST',headers:{...headers,'Idempotency-Key':'recipe-once'},body:JSON.stringify({site:{slug:'recipe-site',name:'Recipe Site'},recipes:['wiki-knowledge']})})
 assert.equal(recipe.status,201);assert.equal((await recipe.json() as any).siteSlug,'recipe-site')
})
