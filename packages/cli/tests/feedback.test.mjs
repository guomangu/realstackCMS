import{test}from'node:test';import{strict as assert}from'node:assert';import{feedbackCommand}from'../src/commands/feedback.mjs';
test('feedback requires site',async()=>{await assert.rejects(()=>feedbackCommand({client:{},sub:'list'}),/siteSlug/)})
