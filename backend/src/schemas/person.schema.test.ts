import assert from 'node:assert/strict';
import test from 'node:test';
import { createPatientSchema, updatePatientSchema } from './person.schema.js';

const patient = {
  first_name: 'Ada',
  last_name: 'Lovelace',
  email: 'ada@example.com',
  phone: '555-0100',
  document_number: '12345678',
  address: 'Calle 123',
  birth_date: '1990-01-01',
  account: {
    username: 'ada',
    password: 'secure-password',
    group_id: 2,
  },
};

test('patient profiles require a linked login account on creation', () => {
  assert.equal(createPatientSchema.safeParse(patient).success, true);

  const { account: _account, ...withoutAccount } = patient;
  assert.equal(createPatientSchema.safeParse(withoutAccount).success, false);
});

test('patient account updates can change login details without requiring a password', () => {
  assert.equal(
    updatePatientSchema.safeParse({ account: { username: 'ada-new', active: false } }).success,
    true,
  );
  assert.equal(
    updatePatientSchema.safeParse({ account: { password: 'short' } }).success,
    false,
  );
});
