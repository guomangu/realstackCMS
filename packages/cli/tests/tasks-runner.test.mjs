import{test}from'node:test';import{strict as assert}from'node:assert';import{tasksRunnerCommand}from'../src/commands/tasks-runner.mjs';
test('tasks-runner needs a site',async()=>assert.rejects(()=>tasksRunnerCommand({client:{},sub:'list'}),/siteSlug/))
