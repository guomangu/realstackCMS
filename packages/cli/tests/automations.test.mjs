import {test} from 'node:test';import assert from 'node:assert/strict';import {automationsCommand} from '../src/commands/automations.mjs'
test('automations lists site rules',async()=>{let url;await automationsCommand({client:{get:async u=>(url=u)},sub:'list',args:['s']});assert.equal(url,'/automations/s')})
