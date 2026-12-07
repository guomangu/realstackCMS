import assert from 'node:assert/strict';import {test} from 'node:test';import {buildBookingPayload,normalizeBookingCalendarNode} from '../src/bookings.mjs'
test('booking helpers normalize nodes and payloads',()=>{assert.equal(normalizeBookingCalendarNode().type,'ui.booking_calendar');assert.equal(buildBookingPayload('visit','now',{email:' A@B.COM'}).customerEmail,'a@b.com')})
