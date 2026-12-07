import{test}from'node:test';import{strict as assert}from'node:assert';import{consentCommand}from'../src/commands/consent.mjs';
test('consent requires site',async()=>{await assert.rejects(()=>consentCommand({client:{},sub:'list'}),/siteSlug/)})
