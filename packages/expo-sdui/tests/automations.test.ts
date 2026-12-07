import assert from 'node:assert/strict';import {test} from 'node:test';import {buildAutomationTriggerPayload,normalizeAutomationLog} from '../src/automations.mjs'
test('automation helpers normalize trigger and log',()=>{assert.equal(buildAutomationTriggerPayload('x').event,'x');assert.equal(normalizeAutomationLog({status:'unknown'}).status,'skipped')})
