import assert from 'node:assert/strict';
import test from 'node:test';
import { patientPermissionAllowlist, permissionCodes } from '../constants/permissions.js';
import { HttpError } from './http-error.js';
import { authenticatedPatientId } from './patient-access.js';

test('patients can purchase packages without direct reservation-create permission', () => {
  assert.equal(patientPermissionAllowlist.includes(permissionCodes.packageBookings.purchase), true);
  assert.equal(patientPermissionAllowlist.includes(permissionCodes.packageBookings.create), false);
});

test('scopes patient accounts by linked patient identity for any group name', () => {
  assert.equal(
    authenticatedPatientId({
      userId: 3,
      groupName: 'Paciente - Prueba',
      personId: 42,
      personType: 'patient',
    }),
    42,
  );
});

test('leaves non-patient identities available to their permission-checked handlers', () => {
  assert.equal(
    authenticatedPatientId({
      userId: 8,
      groupName: 'Profesional - Prueba',
      personId: 53,
      personType: 'professional',
    }),
    null,
  );
});

test('rejects patient accounts without a linked patient profile', () => {
  assert.throws(
    () => authenticatedPatientId({
      userId: 3,
      groupName: 'Paciente - Prueba',
      personId: null,
      personType: 'patient',
    }),
    (error) => error instanceof HttpError && error.statusCode === 403,
  );
});
