// Integration tests for keys.ts
// Tests that require ML-DSA-65/ML-KEM-768 will be skipped if not supported

import { describe, it, expect, beforeAll } from "bun:test";
import {
  generateSigningKeyPair,
  generateKemKeyPair,
  importPublicKey,
  importPrivateKey,
  exportPublicKey,
  exportPrivateKey,
  isPublicKeyHandle,
  isPrivateKeyHandle,
  PublicKeyHandle,
  PrivateKeyHandle,
} from "../../dist/keys.js";
import { QError, ErrorCode } from "../../dist/errors.js";
import { checkAlgorithmSupport } from "../../dist/native.js";

// Check if ML-DSA-65 and ML-KEM-768 are supported at runtime
let hasSigningSupport = false;
let hasKemSupport = false;

beforeAll(() => {
  hasSigningSupport = checkAlgorithmSupport("ml-dsa-65");
  hasKemSupport = checkAlgorithmSupport("ml-kem-768");
});

function skipIfNoSigning() {
  if (!hasSigningSupport) {
    console.log("SKIP: ML-DSA-65 not supported in this runtime");
    return true;
  }
  return false;
}

function skipIfNoKem() {
  if (!hasKemSupport) {
    console.log("SKIP: ML-KEM-768 not supported in this runtime");
    return true;
  }
  return false;
}

function skipIfNoCrypto() {
  if (!hasSigningSupport || !hasKemSupport) {
    console.log("SKIP: ML-DSA-65 or ML-KEM-768 not supported in this runtime");
    return true;
  }
  return false;
}

describe("keys.ts", () => {
  describe("generateSigningKeyPair", () => {
    it("generates a valid signing key pair", async () => {
      if (skipIfNoSigning()) return;
      const pair = await generateSigningKeyPair();
      expect(pair).toBeDefined();
      expect(pair.publicKey).toBeInstanceOf(PublicKeyHandle);
      expect(pair.privateKey).toBeInstanceOf(PrivateKeyHandle);
      expect(pair.publicKey.purpose).toBe("signing");
      expect(pair.privateKey.purpose).toBe("signing");
      expect(pair.publicKey.algorithm).toBe("ml-dsa-65");
      expect(pair.privateKey.algorithm).toBe("ml-dsa-65");
      expect(pair.publicKey.size).toBeGreaterThan(0);
      expect(pair.privateKey.size).toBeGreaterThan(0);
    });

    it("generates unique key pairs on each call", async () => {
      if (skipIfNoSigning()) return;
      const pair1 = await generateSigningKeyPair();
      const pair2 = await generateSigningKeyPair();
      expect(pair1.publicKey.key).not.toBe(pair2.publicKey.key);
      expect(pair1.privateKey.key).not.toBe(pair2.privateKey.key);
    });
  });

  describe("generateKemKeyPair", () => {
    it("generates a valid KEM key pair", async () => {
      if (skipIfNoKem()) return;
      const pair = await generateKemKeyPair();
      expect(pair).toBeDefined();
      expect(pair.publicKey).toBeInstanceOf(PublicKeyHandle);
      expect(pair.privateKey).toBeInstanceOf(PrivateKeyHandle);
      expect(pair.publicKey.purpose).toBe("kem");
      expect(pair.privateKey.purpose).toBe("kem");
      expect(pair.publicKey.algorithm).toBe("ml-kem-768");
      expect(pair.privateKey.algorithm).toBe("ml-kem-768");
      expect(pair.publicKey.size).toBeGreaterThan(0);
      expect(pair.privateKey.size).toBeGreaterThan(0);
    });
  });

  describe("importPublicKey", () => {
    it("imports a valid signing public key from DER", async () => {
      if (skipIfNoSigning()) return;
      const pair = await generateSigningKeyPair();
      const der = exportPublicKey(pair.publicKey);
      const imported = importPublicKey("signing", der);
      expect(imported).toBeInstanceOf(PublicKeyHandle);
      expect(imported.purpose).toBe("signing");
      expect(imported.algorithm).toBe("ml-dsa-65");
    });

    it("imports a valid KEM public key from DER", async () => {
      if (skipIfNoKem()) return;
      const pair = await generateKemKeyPair();
      const der = exportPublicKey(pair.publicKey);
      const imported = importPublicKey("kem", der);
      expect(imported).toBeInstanceOf(PublicKeyHandle);
      expect(imported.purpose).toBe("kem");
      expect(imported.algorithm).toBe("ml-kem-768");
    });

    it("rejects invalid DER format", () => {
      const invalidDer = new Uint8Array([0x00, 0x01, 0x02]);
      expect(() => importPublicKey("signing", invalidDer)).toThrow(
        expect.objectContaining({ code: ErrorCode.INVALID_FORMAT })
      );
    });

    it("rejects oversized DER", () => {
      const oversizedDer = new Uint8Array(64 * 1024 + 1);
      expect(() => importPublicKey("signing", oversizedDer)).toThrow(
        expect.objectContaining({ code: ErrorCode.LIMIT_EXCEEDED })
      );
    });

    it("rejects wrong algorithm for purpose", async () => {
      if (skipIfNoSigning()) return;
      const pair = await generateSigningKeyPair();
      const der = exportPublicKey(pair.publicKey);
      // Try to import signing key as KEM
      expect(() => importPublicKey("kem", der)).toThrow(
        expect.objectContaining({ code: ErrorCode.INVALID_FORMAT })
      );
    });
  });

  describe("importPrivateKey", () => {
    it("imports a valid signing private key from DER", async () => {
      if (skipIfNoSigning()) return;
      const pair = await generateSigningKeyPair();
      const der = exportPrivateKey(pair.privateKey);
      const imported = importPrivateKey("signing", der);
      expect(imported).toBeInstanceOf(PrivateKeyHandle);
      expect(imported.purpose).toBe("signing");
      expect(imported.algorithm).toBe("ml-dsa-65");
    });

    it("imports a valid KEM private key from DER", async () => {
      if (skipIfNoKem()) return;
      const pair = await generateKemKeyPair();
      const der = exportPrivateKey(pair.privateKey);
      const imported = importPrivateKey("kem", der);
      expect(imported).toBeInstanceOf(PrivateKeyHandle);
      expect(imported.purpose).toBe("kem");
      expect(imported.algorithm).toBe("ml-kem-768");
    });

    it("rejects invalid DER format", () => {
      const invalidDer = new Uint8Array([0x00, 0x01, 0x02]);
      expect(() => importPrivateKey("signing", invalidDer)).toThrow(
        expect.objectContaining({ code: ErrorCode.INVALID_FORMAT })
      );
    });

    it("rejects oversized DER", () => {
      const oversizedDer = new Uint8Array(64 * 1024 + 1);
      expect(() => importPrivateKey("signing", oversizedDer)).toThrow(
        expect.objectContaining({ code: ErrorCode.LIMIT_EXCEEDED })
      );
    });

    it("rejects wrong algorithm for purpose", async () => {
      if (skipIfNoSigning()) return;
      const pair = await generateSigningKeyPair();
      const der = exportPrivateKey(pair.privateKey);
      // Try to import signing key as KEM
      expect(() => importPrivateKey("kem", der)).toThrow(
        expect.objectContaining({ code: ErrorCode.INVALID_FORMAT })
      );
    });
  });

  describe("exportPublicKey", () => {
    it("exports a valid DER for signing public key", async () => {
      if (skipIfNoSigning()) return;
      const pair = await generateSigningKeyPair();
      const der = exportPublicKey(pair.publicKey);
      expect(der).toBeInstanceOf(Uint8Array);
      expect(der.length).toBeGreaterThan(0);
    });

    it("exports a valid DER for KEM public key", async () => {
      if (skipIfNoKem()) return;
      const pair = await generateKemKeyPair();
      const der = exportPublicKey(pair.publicKey);
      expect(der).toBeInstanceOf(Uint8Array);
      expect(der.length).toBeGreaterThan(0);
    });

    it("rejects forged public key handle", () => {
      const forged = { __brand: { purpose: "signing", kind: "public" }, algorithm: "ml-dsa-65", size: 256 };
      expect(() => exportPublicKey(forged as any)).toThrow(
        expect.objectContaining({ code: ErrorCode.INVALID_KEY })
      );
    });

    it("rejects private key handle as public", async () => {
      if (skipIfNoSigning()) return;
      const pair = await generateSigningKeyPair();
      expect(() => exportPublicKey(pair.privateKey as any)).toThrow(
        expect.objectContaining({ code: ErrorCode.INVALID_KEY })
      );
    });
  });

  describe("exportPrivateKey", () => {
    it("exports a valid DER for signing private key", async () => {
      if (skipIfNoSigning()) return;
      const pair = await generateSigningKeyPair();
      const der = exportPrivateKey(pair.privateKey);
      expect(der).toBeInstanceOf(Uint8Array);
      expect(der.length).toBeGreaterThan(0);
    });

    it("exports a valid DER for KEM private key", async () => {
      if (skipIfNoKem()) return;
      const pair = await generateKemKeyPair();
      const der = exportPrivateKey(pair.privateKey);
      expect(der).toBeInstanceOf(Uint8Array);
      expect(der.length).toBeGreaterThan(0);
    });

    it("rejects forged private key handle", () => {
      const forged = { __brand: { purpose: "signing", kind: "private" }, algorithm: "ml-dsa-65", size: 256 };
      expect(() => exportPrivateKey(forged as any)).toThrow(
        expect.objectContaining({ code: ErrorCode.INVALID_KEY })
      );
    });

    it("rejects public key handle as private", async () => {
      if (skipIfNoSigning()) return;
      const pair = await generateSigningKeyPair();
      expect(() => exportPrivateKey(pair.publicKey as any)).toThrow(
        expect.objectContaining({ code: ErrorCode.INVALID_KEY })
      );
    });
  });

  describe("DER round-trip", () => {
    it("round-trips signing public key", async () => {
      if (skipIfNoSigning()) return;
      const pair = await generateSigningKeyPair();
      const der = exportPublicKey(pair.publicKey);
      const imported = importPublicKey("signing", der);
      const reExported = exportPublicKey(imported);
      expect(reExported).toEqual(der);
    });

    it("round-trips signing private key", async () => {
      if (skipIfNoSigning()) return;
      const pair = await generateSigningKeyPair();
      const der = exportPrivateKey(pair.privateKey);
      const imported = importPrivateKey("signing", der);
      const reExported = exportPrivateKey(imported);
      expect(reExported).toEqual(der);
    });

    it("round-trips KEM public key", async () => {
      if (skipIfNoKem()) return;
      const pair = await generateKemKeyPair();
      const der = exportPublicKey(pair.publicKey);
      const imported = importPublicKey("kem", der);
      const reExported = exportPublicKey(imported);
      expect(reExported).toEqual(der);
    });

    it("round-trips KEM private key", async () => {
      if (skipIfNoKem()) return;
      const pair = await generateKemKeyPair();
      const der = exportPrivateKey(pair.privateKey);
      const imported = importPrivateKey("kem", der);
      const reExported = exportPrivateKey(imported);
      expect(reExported).toEqual(der);
    });
  });

  describe("type guards", () => {
    it("isPublicKeyHandle returns true for PublicKeyHandle", async () => {
      if (skipIfNoSigning()) return;
      const pair = await generateSigningKeyPair();
      expect(isPublicKeyHandle(pair.publicKey)).toBe(true);
    });

    it("isPublicKeyHandle returns false for PrivateKeyHandle", async () => {
      if (skipIfNoSigning()) return;
      const pair = await generateSigningKeyPair();
      expect(isPublicKeyHandle(pair.privateKey)).toBe(false);
    });

    it("isPublicKeyHandle returns false for plain object", () => {
      expect(isPublicKeyHandle({ __brand: { purpose: "signing", kind: "public" } })).toBe(false);
    });

    it("isPrivateKeyHandle returns true for PrivateKeyHandle", async () => {
      if (skipIfNoSigning()) return;
      const pair = await generateSigningKeyPair();
      expect(isPrivateKeyHandle(pair.privateKey)).toBe(true);
    });

    it("isPrivateKeyHandle returns false for PublicKeyHandle", async () => {
      if (skipIfNoSigning()) return;
      const pair = await generateSigningKeyPair();
      expect(isPrivateKeyHandle(pair.publicKey)).toBe(false);
    });

    it("isPrivateKeyHandle returns false for plain object", () => {
      expect(isPrivateKeyHandle({ __brand: { purpose: "signing", kind: "private" } })).toBe(false);
    });
  });

  describe("cross-purpose rejection", () => {
    it("rejects using signing key for KEM operations", async () => {
      if (skipIfNoCrypto()) return;
      const signPair = await generateSigningKeyPair();
      const kemPair = await generateKemKeyPair();

      // Try to import signing public key as KEM
      const signPubDer = exportPublicKey(signPair.publicKey);
      expect(() => importPublicKey("kem", signPubDer)).toThrow();

      // Try to import KEM public key as signing
      const kemPubDer = exportPublicKey(kemPair.publicKey);
      expect(() => importPublicKey("signing", kemPubDer)).toThrow();
    });
  });
});