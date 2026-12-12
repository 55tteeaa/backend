import test from 'node:test';
import assert from 'node:assert/strict';
import {
  getTodayInRomania,
  getCurrentHourInRomania,
  isValidIsoDate,
  validateBookingRequest,
} from './booking.validation.js';

const validBooking = {
  date: '2026-12-16',
  startHour: 9,
  endHour: 13,
  purpose: 'Analiză de materiale pentru cercetare',
  maxHours: 4,
};

test('validates real ISO calendar dates', () => {
  assert.equal(isValidIsoDate('2026-02-28'), true);
  assert.equal(isValidIsoDate('2026-02-30'), false);
  assert.equal(isValidIsoDate('16-12-2026'), false);
});

test('booking limits duration to four hours and to the resource maximum', () => {
  assert.equal(validateBookingRequest(validBooking, '2026-12-15'), null);
  assert.match(
    validateBookingRequest({ ...validBooking, endHour: 12, maxHours: 2 }, '2026-12-15'),
    /maximă pentru această resursă/
  );
  assert.match(
    validateBookingRequest({ ...validBooking, endHour: 14, maxHours: 8 }, '2026-12-15'),
    /maximă a unei rezervări/
  );
});

test('rejects past dates, weekends, out-of-hours, and blank purposes', () => {
  assert.match(validateBookingRequest(validBooking, '2026-12-17'), /trecut/);
  assert.match(
    validateBookingRequest({ ...validBooking, date: '2026-12-19' }, '2026-12-15'),
    /luni până vineri/
  );
  assert.match(
    validateBookingRequest({ ...validBooking, date: '2026-12-15', startHour: 9, endHour: 10 }, '2026-12-15', 9),
    /după ora curentă/
  );
  assert.match(
    validateBookingRequest({ ...validBooking, startHour: 7 }, '2026-12-15'),
    /08:00 și 17:00/
  );
  assert.match(
    validateBookingRequest({ ...validBooking, purpose: ' ' }, '2026-12-15'),
    /Scopul rezervării/
  );
});

test('today is calculated in the Romanian timezone', () => {
  assert.equal(getTodayInRomania(new Date('2026-12-14T23:30:00.000Z')), '2026-12-15');
  assert.equal(getCurrentHourInRomania(new Date('2026-12-14T23:30:00.000Z')), 1);
});
