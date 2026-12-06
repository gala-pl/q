// Native Node.js crypto boundary — only module importing node:crypto directly

import { QError } from './errors.js';
import * as crypto from 'node:crypto';

export type KeyObject = crypto.KeyObject;

let capabilityCache: Map<string, boolean> | null = null;

export function checkRuntimeSupport(): void {
  // Verify ML-DSA-65 support
  try {
    const genKeyPairSync = crypto.generateKeyPairSync as (
      algo: string
    ) => crypto.KeyPairKeyObjectResult;
    genKeyPairSync('ml-dsa-65');
  } catch {
    throw QError.unsupportedRuntime('ML-DSA-65 not supported in this Node.js build');
  }

  // Verify ML-KEM-768 support
  try {
    const genKeyPairSync = crypto.generateKeyPairSync as (
      algo: string
    ) => crypto.KeyPairKeyObjectResult;
    genKeyPairSync('ml-kem-768');
  } catch {
    throw QError.unsupportedRuntime('ML-KEM-768 not supported in this Node.js build');
  }

  // Verify SHA-384 support
  try {
    crypto.createHash('sha384');
  } catch {
    throw QError.unsupportedRuntime('SHA-384 not supported');
  }

  // Verify randomBytes support
  try {
    crypto.randomBytes(32);
  } catch {
    throw QError.unsupportedRuntime('CSPRNG not supported');
  }
}

export function checkAlgorithmSupport(algorithm: string): boolean {
  if (!capabilityCache) {
    capabilityCache = new Map();
  }

  const cached = capabilityCache.get(algorithm);

  if (cached !== undefined) {
    return cached;
  }

  let supported = false;

  try {
    switch (algorithm) {
      case 'ml-dsa-65': {
        const genKeyPairSync = crypto.generateKeyPairSync as (
          algo: string
        ) => crypto.KeyPairKeyObjectResult;
        genKeyPairSync('ml-dsa-65');
        supported = true;
        break;
      }
      case 'ml-kem-768': {
        const genKeyPairSync = crypto.generateKeyPairSync as (
          algo: string
        ) => crypto.KeyPairKeyObjectResult;
        genKeyPairSync('ml-kem-768');
        supported = true;
        break;
      }
      case 'sha384':
        crypto.createHash('sha384');
        supported = true;
        break;
      case 'rsa-oaep-sha256': {
        const { privateKey } = crypto.generateKeyPairSync('rsa', {
          modulusLength: 2048,
        });
        crypto.privateDecrypt(
          {
            key: privateKey,
            padding: crypto.constants.RSA_PKCS1_OAEP_PADDING,
            oaepHash: 'sha256',
          },
          new Uint8Array(256)
        );
        supported = true;
        break;
      }
    }
  } catch {
    supported = false;
  }

  capabilityCache.set(algorithm, supported);
  return supported;
}

export function requireAlgorithm(algorithm: string): void {
  if (!checkAlgorithmSupport(algorithm)) {
    throw QError.unsupportedAlgorithm(`Algorithm not supported: ${algorithm}`);
  }
}

function checkAlgorithm(algorithm: string): void {
  if (!checkAlgorithmSupport(algorithm)) {
    throw QError.unsupportedRuntime(`${algorithm} not supported in this Node.js build`);
  }
}

export function generateSigningKeyPair(): Promise<{
  publicKey: KeyObject;
  privateKey: KeyObject;
}> {
  checkAlgorithm('ml-dsa-65');
  return new Promise((resolve, reject) => {
    const genKeyPair = crypto.generateKeyPair as (
      algo: string,
      options: unknown,
      callback: (err: Error | null, publicKey: KeyObject, privateKey: KeyObject) => void
    ) => void;
    genKeyPair(
      'ml-dsa-65',
      {},
      (err: Error | null, publicKey: KeyObject, privateKey: KeyObject) => {
        if (err) {
          reject(QError.cryptoFailed('Failed to generate ML-DSA-65 key pair', err));
        } else {
          resolve({ publicKey, privateKey });
        }
      }
    );
  });
}

export function generateKemKeyPair(): Promise<{
  publicKey: KeyObject;
  privateKey: KeyObject;
}> {
  checkAlgorithm('ml-kem-768');
  return new Promise((resolve, reject) => {
    const genKeyPair = crypto.generateKeyPair as (
      algo: string,
      options: unknown,
      callback: (err: Error | null, publicKey: KeyObject, privateKey: KeyObject) => void
    ) => void;
    genKeyPair(
      'ml-kem-768',
      {},
      (err: Error | null, publicKey: KeyObject, privateKey: KeyObject) => {
        if (err) {
          reject(QError.cryptoFailed('Failed to generate ML-KEM-768 key pair', err));
        } else {
          resolve({ publicKey, privateKey });
        }
      }
    );
  });
}

export function exportPublicKey(key: KeyObject): Uint8Array {
  return key.export({ type: 'spki', format: 'der' }) as Uint8Array;
}

export function exportPrivateKey(key: KeyObject): Uint8Array {
  return key.export({ type: 'pkcs8', format: 'der' }) as Uint8Array;
}

export function importPublicKey(
  _purpose: 'signing' | 'kem' | 'encryption',
  der: Uint8Array
): KeyObject {
  try {
    return crypto.createPublicKey({
      key: Buffer.from(der),
      format: 'der',
      type: 'spki',
    });
  } catch (err) {
    throw QError.invalidFormat(`Failed to import public key`, err as Error);
  }
}

export function importPrivateKey(
  _purpose: 'signing' | 'kem' | 'encryption',
  der: Uint8Array
): KeyObject {
  try {
    return crypto.createPrivateKey({
      key: Buffer.from(der),
      format: 'der',
      type: 'pkcs8',
    });
  } catch (err) {
    throw QError.invalidFormat(`Failed to import private key`, err as Error);
  }
}

export function sign(data: Uint8Array, privateKey: KeyObject): Promise<Uint8Array> {
  return new Promise((resolve, reject) => {
    crypto.sign(null, data, privateKey, (err: Error | null, signature: Uint8Array) => {
      if (err) {
        reject(QError.cryptoFailed('Signing failed', err));
      } else {
        resolve(signature);
      }
    });
  });
}

export function verify(
  data: Uint8Array,
  signature: Uint8Array,
  publicKey: KeyObject
): Promise<boolean> {
  return new Promise((resolve, reject) => {
    crypto.verify(null, data, publicKey, signature, (err: Error | null, result: boolean) => {
      if (err) {
        reject(QError.cryptoFailed('Verification failed', err));
      } else {
        resolve(result);
      }
    });
  });
}

export function encapsulate(
  publicKey: KeyObject
): Promise<{ ciphertext: Uint8Array; secret: Uint8Array }> {
  return new Promise((resolve, reject) => {
    const cryptoWithEncapsulate = crypto as typeof crypto & {
      encapsulate: (
        key: KeyObject,
        callback: (
          err: Error | null,
          result: { ciphertext: Uint8Array; sharedKey: Uint8Array }
        ) => void
      ) => void;
    };
    cryptoWithEncapsulate.encapsulate(
      publicKey,
      (err: Error | null, result: { ciphertext: Uint8Array; sharedKey: Uint8Array }) => {
        if (err) {
          reject(QError.cryptoFailed('Encapsulation failed', err));
        } else {
          resolve({ ciphertext: result.ciphertext, secret: result.sharedKey });
        }
      }
    );
  });
}

export function decapsulate(ciphertext: Uint8Array, privateKey: KeyObject): Promise<Uint8Array> {
  return new Promise((resolve, reject) => {
    const cryptoWithDecapsulate = crypto as typeof crypto & {
      decapsulate: (
        key: KeyObject,
        ciphertext: Uint8Array,
        callback: (err: Error | null, secret: Uint8Array) => void
      ) => void;
    };
    cryptoWithDecapsulate.decapsulate(
      privateKey,
      ciphertext,
      (err: Error | null, secret: Uint8Array) => {
        if (err) {
          reject(QError.cryptoFailed('Decapsulation failed', err));
        } else {
          resolve(secret);
        }
      }
    );
  });
}

export function hash(data: Uint8Array): Uint8Array {
  return crypto.createHash('sha384').update(data).digest();
}

export function random(length: number): Uint8Array {
  return crypto.randomBytes(length);
}

export function rsaOaepDecrypt(ciphertext: Uint8Array, privateKey: KeyObject): Uint8Array {
  try {
    return crypto.privateDecrypt(
      {
        key: privateKey,
        padding: crypto.constants.RSA_PKCS1_OAEP_PADDING,
        oaepHash: 'sha256',
      },
      ciphertext
    );
  } catch (err) {
    throw QError.cryptoFailed('RSA-OAEP decryption failed', err as Error);
  }
}

export function getKeyDetails(key: KeyObject): {
  algorithm: string;
  size: number;
} {
  const algo = (key as { asymmetricKeyType?: string }).asymmetricKeyType || 'unknown';
  const size = (key as { keySize?: number }).keySize || 0;

  return { algorithm: algo, size };
}
