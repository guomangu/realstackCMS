import{test}from'node:test';import{strict as assert}from'node:assert';import{normalizeLoyaltyWallet}from'../src/loyalty.mjs';
test('loyalty handles invalid values',()=>assert.deepEqual(normalizeLoyaltyWallet(null),[]))
