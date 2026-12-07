import{test}from'node:test';import{strict as assert}from'node:assert';import{inspectApiMapping}from'../src/api-mapper.mjs';
test('api-mapper handles empty data',()=>assert.ok(inspectApiMapping({},{})))
