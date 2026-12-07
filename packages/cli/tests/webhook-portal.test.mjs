import{test}from'node:test';import{strict as assert}from'node:assert';import{webhookPortalCommand}from'../src/commands/webhook-portal.mjs';
test('webhook-portal needs a site',async()=>assert.rejects(()=>webhookPortalCommand({client:{},sub:'list'}),/siteSlug/))
