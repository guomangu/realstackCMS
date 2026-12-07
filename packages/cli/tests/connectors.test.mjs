import {test} from 'node:test';import assert from 'node:assert/strict';import {connectorsCommand} from '../src/commands/connectors.mjs'
test('connectors lists site',async()=>{let url;await connectorsCommand({client:{get:async u=>(url=u)},sub:'list',args:['s']});assert.equal(url,'/connectors/s')})
