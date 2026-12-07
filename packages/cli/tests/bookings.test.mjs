import {test} from 'node:test';import assert from 'node:assert/strict';import {bookingsCommand} from '../src/commands/bookings.mjs'
test('bookings lists site bookings',async()=>{let url;await bookingsCommand({client:{get:async u=>(url=u)},sub:'list',args:['s']});assert.equal(url,'/bookings/s')})
