// GATED — Public-key encryption (requires reviewed HPKE PQ profile)
// Not implemented in v0.1

import { QError } from './errors.js';

export function encrypt(_data: string | Uint8Array, _key: unknown): Promise<Uint8Array> {
  throw QError.unsupportedRuntime('Public-key encryption is gated behind design review (M3/M4)');
}

export function decrypt(_envelope: Uint8Array, _key: unknown): Promise<Uint8Array> {
  throw QError.unsupportedRuntime('Public-key encryption is gated behind design review (M3/M4)');
}
