import{test}from'node:test';import{strict as assert}from'node:assert';import{normalizeConsentConfig}from'../src/consent.mjs';
test('consent normalizes null',()=>assert.deepEqual(normalizeConsentConfig(null),[]))
