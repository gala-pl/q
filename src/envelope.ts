// GATED — Envelope format and inspection (requires approved encryption profile)
// Not implemented in v0.1

import { QError } from './errors.js';

export interface EnvelopeInfo {
  version: number;
  suite: string;
  ciphertextLength: number;
  aadLength: number;
}

export function inspect(_envelope: Uint8Array): EnvelopeInfo {
  throw QError.unsupportedRuntime(
    'Envelope inspection is gated behind encryption design review (M3/M4)'
  );
}
