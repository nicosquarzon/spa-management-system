import assert from 'node:assert/strict';
import test from 'node:test';
import { createSpecialtySchema, updateSpecialtySchema } from './specialty.schema.js';

test('specialty images accept optimized data URLs and can be removed', () => {
  assert.equal(
    createSpecialtySchema.safeParse({
      name: 'Masajes',
      image_data: 'data:image/webp;base64,AAAA',
    }).success,
    true,
  );
  assert.equal(
    updateSpecialtySchema.safeParse({ image_data: null }).success,
    true,
  );
  assert.equal(
    updateSpecialtySchema.safeParse({ image_data: 'https://example.com/image.jpg' }).success,
    false,
  );
});
