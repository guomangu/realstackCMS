import{test}from'node:test';import{strict as assert}from'node:assert';import{visibleWizardSteps}from'../src/webform-wizard.mjs';
test('webform-wizard handles empty data',()=>assert.ok(visibleWizardSteps([],{})))
