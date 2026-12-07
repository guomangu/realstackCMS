import{test}from'node:test';import{strict as assert}from'node:assert';import{normalizeTaskRuns}from'../src/task-runner.mjs';
test('task-runner handles invalid values',()=>assert.deepEqual(normalizeTaskRuns(null),[]))
