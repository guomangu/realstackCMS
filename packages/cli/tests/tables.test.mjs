import{test}from'node:test';import{strict as assert}from'node:assert';import{tablesCommand}from'../src/commands/tables.mjs';
test('tables requires site',async()=>{await assert.rejects(()=>tablesCommand({client:{},sub:'list'}),/siteSlug/)})
