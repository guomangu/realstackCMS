import{test}from'node:test';import{strict as assert}from'node:assert';import{onboardingCommand}from'../src/commands/onboarding.mjs';
test('onboarding needs a site',async()=>assert.rejects(()=>onboardingCommand({client:{},sub:'list'}),/siteSlug/))
