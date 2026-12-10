import assert from 'node:assert/strict';
import test from 'node:test';
import { updatePatientAppointmentSchema } from './appointment.schema.js';

test('patient appointment updates can only cancel the appointment', () => {
  assert.equal(updatePatientAppointmentSchema.safeParse({ status: 'CANCELLED' }).success, true);
  assert.equal(updatePatientAppointmentSchema.safeParse({ status: 'CONFIRMED' }).success, false);
  assert.equal(
    updatePatientAppointmentSchema.safeParse({
      status: 'CANCELLED',
      patient_id: 42,
    }).success,
    false,
  );
  assert.equal(
    updatePatientAppointmentSchema.safeParse({
      status: 'CANCELLED',
      datetime: '2030-01-01T10:00:00Z',
    }).success,
    false,
  );
});
