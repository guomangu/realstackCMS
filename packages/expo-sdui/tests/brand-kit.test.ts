import{test}from'node:test';import{strict as assert}from'node:assert';import{normalizeBrandKit}from'../src/brand-kit.mjs';
test('brand-kit normalizes null',()=>assert.deepEqual(normalizeBrandKit(null),[]))
