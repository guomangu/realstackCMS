import{test}from'node:test';import{strict as assert}from'node:assert';import{importersCommand}from'../src/commands/importers.mjs';
test('importers needs a site',async()=>assert.rejects(()=>importersCommand({client:{},sub:'list'}),/siteSlug/))
