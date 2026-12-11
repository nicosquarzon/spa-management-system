import assert from 'node:assert/strict';
import test from 'node:test';
import { createServiceSchema } from './service.schema.js';

const service = {
  specialty_id: 1,
  name: 'Masaje relajante',
  current_price: 10000,
  duration_minutes: 60,
};

test('requires a valid advance amount when a service requires a deposit', () => {
  assert.equal(createServiceSchema.safeParse({
    ...service,
    requiere_advance: true,
    advance_amount: 2500,
  }).success, true);

  assert.equal(createServiceSchema.safeParse({
    ...service,
    requiere_advance: true,
  }).success, false);

  assert.equal(createServiceSchema.safeParse({
    ...service,
    requiere_advance: true,
    advance_amount: 10001,
  }).success, false);
});

test('defaults the advance requirement to false', () => {
  const parsed = createServiceSchema.parse(service);
  assert.equal(parsed.requiere_advance, false);
});
