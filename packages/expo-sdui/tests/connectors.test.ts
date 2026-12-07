import assert from 'node:assert/strict';import {test} from 'node:test';import {normalizeFederatedFeedNode,normalizeFederatedItems} from '../src/connectors.mjs'
test('connector helpers normalize feeds and ids',()=>{assert.equal(normalizeFederatedFeedNode().props.limit,10);assert.equal(normalizeFederatedItems([{externalId:' x '}])[0].externalId,'x')})
