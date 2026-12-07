import{test}from'node:test';import{strict as assert}from'node:assert';import{normalizeOnboardingTour}from'../src/onboarding.mjs';
test('onboarding handles invalid values',()=>assert.deepEqual(normalizeOnboardingTour(null),[]))
