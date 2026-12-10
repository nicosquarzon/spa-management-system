import assert from 'node:assert/strict';
import test from 'node:test';
import { authenticatedProfessionalId, requireProfessionalId } from './professional-access.js';

test('professional identity is derived from the authenticated profile', () => {
  assert.equal(
    authenticatedProfessionalId({
      userId: 7,
      groupName: 'Profesional - Prueba',
      personId: 42,
      personType: 'professional',
    }),
    42,
  );
  assert.throws(
    () => authenticatedProfessionalId({
      userId: 7,
      groupName: 'Profesional - Prueba',
      personId: null,
      personType: null,
    }),
    (error: unknown) => typeof error === 'object' && error !== null && 'statusCode' in error && error.statusCode === 403,
  );
  assert.throws(
    () => requireProfessionalId({
      userId: 7,
      groupName: 'Administrador - Prueba',
      personId: null,
      personType: null,
    }),
    (error: unknown) => typeof error === 'object' && error !== null && 'statusCode' in error && error.statusCode === 403,
  );
});
