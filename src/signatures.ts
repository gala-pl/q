/**
 * ML-DSA-65 digital signatures (FIPS 204).
 *
 * Provides signing and verification using the ML-DSA-65 algorithm
 * via Node.js native crypto bindings.
 */

import { QError } from './errors.js';
import { validateMessage, snapshotMessage } from './bytes.js';
import type { PrivateKey, PublicKey } from './types.js';
import { PrivateKeyHandle, PublicKeyHandle } from './keys.js';
import * as native from './native.js';

/**
 * Signs a message using an ML-DSA-65 private key.
 * @param data - The message to sign (string or Uint8Array)
 * @param privateKey - The private key handle for signing
 * @returns A Promise resolving to the signature bytes
 * @throws QError if key is invalid, not a signing key, or signing fails
 */
export function sign(
  data: string | Uint8Array,
  privateKey: PrivateKey<'signing'>
): Promise<Uint8Array> {
  // Verify the key is a valid PrivateKeyHandle for signing
  if (!(privateKey instanceof PrivateKeyHandle)) {
    throw QError.invalidKey('Invalid or forged private key handle');
  }
  privateKey.verify('signing', PrivateKeyHandle.brand);

  const message = snapshotMessage(validateMessage(data, 'Message'));
  return native.sign(message, privateKey.key);
}

/**
 * Verifies a signature using an ML-DSA-65 public key.
 * @param data - The original message (string or Uint8Array)
 * @param signature - The signature bytes to verify
 * @param publicKey - The public key handle for verification
 * @returns A Promise resolving to true if valid, false if invalid
 * @throws QError if key is invalid, not a signing key, or verification fails unexpectedly
 */
export async function verify(
  data: string | Uint8Array,
  signature: Uint8Array,
  publicKey: PublicKey<'signing'>
): Promise<boolean> {
  // Verify the key is a valid PublicKeyHandle for signing
  if (!(publicKey instanceof PublicKeyHandle)) {
    throw QError.invalidKey('Invalid or forged public key handle');
  }
  publicKey.verify('signing', PublicKeyHandle.brand);

  const message = snapshotMessage(validateMessage(data, 'Message'));
  const sig = validateMessage(signature, 'Signature');

  try {
    return await native.verify(message, sig, publicKey.key);
  } catch (err) {
    if (err instanceof QError) {
      throw err;
    }
    throw QError.cryptoFailed('Verification error', err as Error);
  }
}
