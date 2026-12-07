import { test } from 'node:test'
import assert from 'node:assert/strict'
import { commerceCommand } from '../src/commands/commerce.mjs'
test('commerce products command targets site endpoint', async () => { let url; await commerceCommand({client:{get:async value=>(url=value)},sub:'products',args:['shop']}); assert.equal(url,'/commerce/shop/products') })
