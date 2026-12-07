import{test}from'node:test';import{strict as assert}from'node:assert';import{apiMapperCommand}from'../src/commands/api-mapper.mjs';
test('api-mapper requires site',async()=>assert.rejects(()=>apiMapperCommand({client:{},sub:'list'}),/siteSlug/))
