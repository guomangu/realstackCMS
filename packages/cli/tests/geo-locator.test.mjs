import{test}from'node:test';import{strict as assert}from'node:assert';import{geoLocatorCommand}from'../src/commands/geo-locator.mjs';
test('geo-locator requires site',async()=>{await assert.rejects(()=>geoLocatorCommand({client:{},sub:'list'}),/siteSlug/)})
