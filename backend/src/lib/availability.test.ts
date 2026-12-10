import assert from 'node:assert/strict';
import test from 'node:test';
import { availableStartTimes, isHalfHourBoundary } from './availability.js';

const date = (hour: number, minute = 0) =>
  new Date(Date.UTC(2026, 11, 10, hour, minute));

test('creates half-hour starts only when the full service fits in the released range', () => {
  const starts = availableStartTimes(
    { startsAt: date(9), endsAt: date(11) },
    60,
    [],
  );

  assert.deepEqual(starts, [date(9), date(9, 30), date(10)]);
});

test('does not offer starts that overlap a reserved appointment', () => {
  const starts = availableStartTimes(
    { startsAt: date(9), endsAt: date(11) },
    60,
    [{ startsAt: date(9, 30), endsAt: date(10) }],
  );

  assert.deepEqual(starts, [date(10)]);
});

test('validates half-hour schedule boundaries', () => {
  assert.equal(isHalfHourBoundary(date(9, 30)), true);
  assert.equal(isHalfHourBoundary(date(9, 15)), false);
});
