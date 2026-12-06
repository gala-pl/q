// Type tests for q library
// These tests verify compile-time type safety using @ts-expect-error

import type { Bytes, Message, KeyPurpose, PublicKey, PrivateKey, KeyPair } from "../../src/types.js";
import type { QError, ErrorCode } from "../../src/errors.js";
import { isPublicKeyHandle, isPrivateKeyHandle, PublicKeyHandle, PrivateKeyHandle } from "../../src/keys.js";

// Test that types are correctly exported
const _bytes: Bytes = new Uint8Array(32);
const _messageString: Message = "hello";
const _messageBytes: Message = new Uint8Array(32);
const _purpose: KeyPurpose = "signing";

// Test key types
type _SigningPublicKey = PublicKey<"signing">;
type _KemPrivateKey = PrivateKey<"kem">;
type _EncryptionKeyPair = KeyPair<"encryption">;

// Test that key purpose is enforced
const _checkPurpose: KeyPurpose = "signing";
// @ts-expect-error - invalid purpose
const _badPurpose: KeyPurpose = "invalid";

// Test error types
const _qerror: QError = new QError(ErrorCode.INVALID_INPUT, "test");
const _code: ErrorCode = ErrorCode.INVALID_KEY;

// Test type guards
function testTypeGuards(key: PublicKeyHandle | PrivateKeyHandle | unknown): void {
  if (isPublicKeyHandle(key)) {
    // key is PublicKeyHandle
    const _purpose = key.purpose;
  } else if (isPrivateKeyHandle(key)) {
    // key is PrivateKeyHandle
    const _purpose = key.purpose;
  }
}

// Test that public/private key handles are distinct
function testKeySeparation(): void {
  const pub: PublicKeyHandle<"signing"> = {} as PublicKeyHandle<"signing">;
  const priv: PrivateKeyHandle<"signing"> = {} as PrivateKeyHandle<"signing">;

  // These should be compatible with the generic types
  const _pubKey: PublicKey<"signing"> = pub;
  const _privKey: PrivateKey<"signing"> = priv;

  // @ts-expect-error - public key not assignable to private key
  const _bad1: PrivateKey<"signing"> = pub;
  // @ts-expect-error - private key not assignable to public key
  const _bad2: PublicKey<"signing"> = priv;
}

// Test purpose separation
function testPurposeSeparation(): void {
  const signPub: PublicKey<"signing"> = {} as PublicKey<"signing">;
  const kemPub: PublicKey<"kem"> = {} as PublicKey<"kem">;

  // @ts-expect-error - signing public key not assignable to kem public key
  const _bad1: PublicKey<"kem"> = signPub;
  // @ts-expect-error - kem public key not assignable to signing public key
  const _bad2: PublicKey<"signing"> = kemPub;
}

// Verify exports are available
const _exports = {
  isPublicKeyHandle,
  isPrivateKeyHandle,
  PublicKeyHandle,
  PrivateKeyHandle,
};

export {}; // Ensure this is a module