// Byte validation, limits, and snapshot utilities

import { QError } from './errors.js';

export const LIMITS = {
  DER_MAX_BYTES: 64 * 1024, // 64 KiB
  MESSAGE_MAX_BYTES: 16 * 1024 * 1024, // 16 MiB
  RANDOM_MAX_BYTES: 1024 * 1024, // 1 MiB
} as const;

export function validateBytes(input: unknown, name: string, maxBytes: number): Uint8Array {
  if (!(input instanceof Uint8Array)) {
    throw QError.invalidInput(`${name} must be a Uint8Array`);
  }

  if (input.byteLength > maxBytes) {
    throw QError.limitExceeded(`${name} exceeds maximum size of ${maxBytes} bytes`);
  }

  return input;
}

export function validateMessage(input: unknown, name: string): Uint8Array {
  if (typeof input === 'string') {
    const encoded = new TextEncoder().encode(input);

    if (encoded.byteLength > LIMITS.MESSAGE_MAX_BYTES) {
      throw QError.limitExceeded(
        `${name} exceeds maximum size of ${LIMITS.MESSAGE_MAX_BYTES} bytes`
      );
    }
    return encoded;
  }

  return validateBytes(input, name, LIMITS.MESSAGE_MAX_BYTES);
}

export function validateDer(input: unknown, name: string): Uint8Array {
  return validateBytes(input, name, LIMITS.DER_MAX_BYTES);
}

export function validateRandomLength(length: number): number {
  if (!Number.isInteger(length) || length < 0) {
    throw QError.invalidInput('Random length must be a non-negative integer');
  }

  if (length > LIMITS.RANDOM_MAX_BYTES) {
    throw QError.limitExceeded(`Random length exceeds maximum of ${LIMITS.RANDOM_MAX_BYTES} bytes`);
  }

  return length;
}

export function snapshot(input: Uint8Array): Uint8Array {
  if (input.byteLength === 0) {
    return new Uint8Array(0);
  }

  const copy = new Uint8Array(input.byteLength);
  copy.set(input);

  return copy;
}

export function snapshotMessage(input: string | Uint8Array): Uint8Array {
  if (typeof input === 'string') {
    return new TextEncoder().encode(input);
  }

  return snapshot(input);
}

export function clearBuffer(buffer: Uint8Array): void {
  if (buffer.byteLength > 0) {
    buffer.fill(0);
  }
}

export function concatBuffers(...buffers: Uint8Array[]): Uint8Array {
  const totalLength = buffers.reduce((sum, b) => sum + b.byteLength, 0);

  const result = new Uint8Array(totalLength);
  let offset = 0;

  for (const buf of buffers) {
    result.set(buf, offset);
    offset += buf.byteLength;
  }

  return result;
}

export function equalBytes(a: Uint8Array, b: Uint8Array): boolean {
  if (a.byteLength !== b.byteLength) {
    return false;
  }

  let result = 0;
  for (let i = 0; i < a.byteLength; i++) {
    result |= (a[i] ?? 0) ^ (b[i] ?? 0);
  }

  return result === 0;
}
