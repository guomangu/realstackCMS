import{test}from'node:test';import{strict as assert}from'node:assert';import{brandKitCommand}from'../src/commands/brand-kit.mjs';
test('brand-kit requires site',async()=>{await assert.rejects(()=>brandKitCommand({client:{},sub:'list'}),/siteSlug/)})
