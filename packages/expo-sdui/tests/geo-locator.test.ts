import{test}from'node:test';import{strict as assert}from'node:assert';import{normalizeGeoLocations}from'../src/geo-locator.mjs';
test('geo-locator normalizes null',()=>assert.deepEqual(normalizeGeoLocations(null),[]))
