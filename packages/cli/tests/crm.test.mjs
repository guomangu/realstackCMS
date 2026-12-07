import { test } from 'node:test'
import assert from 'node:assert/strict'
import { crmCommand } from '../src/commands/crm.mjs'
test('crm contacts command targets site endpoint', async () => { let url; await crmCommand({client:{get:async value=>(url=value)},sub:'contacts',args:['news']}); assert.equal(url,'/crm/news/contacts') })
