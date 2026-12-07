import{test}from'node:test';import{strict as assert}from'node:assert';import{normalizeWebhookPortal}from'../src/webhook-portal.mjs';
test('webhook-portal handles invalid values',()=>assert.deepEqual(normalizeWebhookPortal(null),[]))
