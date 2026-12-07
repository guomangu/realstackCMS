import{test}from'node:test';import{strict as assert}from'node:assert';import{flowsCommand}from'../src/commands/flows.mjs';
test('flows requires site',async()=>assert.rejects(()=>flowsCommand({client:{},sub:'list'}),/siteSlug/))
