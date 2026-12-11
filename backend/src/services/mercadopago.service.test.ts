import assert from 'node:assert/strict';
import { createHmac } from 'node:crypto';
import test from 'node:test';
import { verifyWebhookSignature } from './mercadopago.service.js';

test('validates Mercado Pago webhook signatures against the documented manifest', () => {
  const secret = 'test-secret';
  const requestId = 'request-123';
  const dataId = '123456789';
  const timestamp = '1700000000';
  const manifest = `id:${dataId};request-id:${requestId};ts:${timestamp};`;
  const signature = createHmac('sha256', secret).update(manifest).digest('hex');
  const header = `ts=${timestamp},v1=${signature}`;

  assert.equal(verifyWebhookSignature(header, requestId, dataId, secret), true);
  assert.equal(verifyWebhookSignature(header, requestId, '987654321', secret), false);
  assert.equal(verifyWebhookSignature(header, 'other-request', dataId, secret), false);
});
