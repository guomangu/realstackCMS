import{test}from'node:test';import{strict as assert}from'node:assert';import{normalizeFeedbackPosts}from'../src/feedback.mjs';
test('feedback normalizes null',()=>assert.deepEqual(normalizeFeedbackPosts(null),[]))
