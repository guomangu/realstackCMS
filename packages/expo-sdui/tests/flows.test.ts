import{test}from'node:test';import{strict as assert}from'node:assert';import{normalizeFlowRuns}from'../src/flows.mjs';
test('flows handles empty data',()=>assert.ok(normalizeFlowRuns({},{})))
