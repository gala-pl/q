// Hash and random primitives

import { validateMessage, validateRandomLength, snapshotMessage } from './bytes.js';
import * as native from './native.js';

export function hash(data: string | Uint8Array): Uint8Array {
  const message = snapshotMessage(validateMessage(data, 'Hash input'));

  return native.hash(message);
}

export function random(length: number): Uint8Array {
  validateRandomLength(length);

  return native.random(length);
}
