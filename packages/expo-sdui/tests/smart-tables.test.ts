import{test}from'node:test';import{strict as assert}from'node:assert';import{normalizeSmartTable}from'../src/smart-tables.mjs';
test('smart-tables normalizes null',()=>assert.deepEqual(normalizeSmartTable(null),[]))
