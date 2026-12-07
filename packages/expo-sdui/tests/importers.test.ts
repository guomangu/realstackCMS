import{test}from'node:test';import{strict as assert}from'node:assert';import{normalizeImportJobs}from'../src/importers.mjs';
test('importers handles invalid values',()=>assert.deepEqual(normalizeImportJobs(null),[]))
