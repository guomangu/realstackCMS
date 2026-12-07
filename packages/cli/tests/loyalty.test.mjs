import{test}from'node:test';import{strict as assert}from'node:assert';import{loyaltyCommand}from'../src/commands/loyalty.mjs';
test('loyalty needs a site',async()=>assert.rejects(()=>loyaltyCommand({client:{},sub:'list'}),/siteSlug/))
