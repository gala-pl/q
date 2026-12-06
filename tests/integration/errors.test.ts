// Integration tests for errors

import { describe, it, expect } from "bun:test";
import { QError, ErrorCode, assertValidCode } from "../../dist/errors.js";

describe("errors integration", () => {
  describe("QError construction", () => {
    it("creates errors with correct codes", () => {
      const tests = [
        [QError.invalidInput("test"), ErrorCode.INVALID_INPUT],
        [QError.invalidKey("test"), ErrorCode.INVALID_KEY],
        [QError.invalidFormat("test"), ErrorCode.INVALID_FORMAT],
        [QError.unsupportedRuntime("test"), ErrorCode.UNSUPPORTED_RUNTIME],
        [QError.unsupportedAlgorithm("test"), ErrorCode.UNSUPPORTED_ALGORITHM],
        [QError.limitExceeded("test"), ErrorCode.LIMIT_EXCEEDED],
        [QError.authenticationFailed("test"), ErrorCode.AUTHENTICATION_FAILED],
        [QError.cryptoFailed("test"), ErrorCode.CRYPTO_FAILED],
        [QError.migrationFailed("test"), ErrorCode.MIGRATION_FAILED],
      ] as const;

      for (const [err, code] of tests) {
        expect(err).toBeInstanceOf(QError);
        expect(err.code).toBe(code);
        expect(err.message).toBe("test");
        expect(err.name).toBe("QError");
      }
    });

    it("chains cause correctly", () => {
      const cause = new Error("original error");
      const err = QError.cryptoFailed("wrapped", cause);
      expect(err.cause).toBe(cause);
    });

    it("has no sensitive data in messages by default", () => {
      // Messages are user-provided; library doesn't inject secrets
      const err = QError.cryptoFailed("operation failed");
      expect(err.message).not.toContain("key");
      expect(err.message).not.toContain("secret");
      expect(err.message).not.toContain("private");
    });
  });

  describe("ErrorCode enum", () => {
    it("contains all expected codes", () => {
      const expectedCodes = [
        "INVALID_INPUT",
        "INVALID_KEY",
        "INVALID_FORMAT",
        "UNSUPPORTED_RUNTIME",
        "UNSUPPORTED_ALGORITHM",
        "LIMIT_EXCEEDED",
        "AUTHENTICATION_FAILED",
        "CRYPTO_FAILED",
        "MIGRATION_FAILED",
      ];
      for (const code of expectedCodes) {
        expect(ErrorCode[code as keyof typeof ErrorCode]).toBe(code);
      }
    });

    it("has exactly 9 codes", () => {
      expect(Object.keys(ErrorCode).length).toBe(9);
    });
  });

  describe("assertValidCode", () => {
    it("accepts all valid codes", () => {
      for (const code of Object.values(ErrorCode)) {
        expect(() => assertValidCode(code)).not.toThrow();
      }
    });

    it("rejects invalid codes", () => {
      expect(() => assertValidCode("INVALID")).toThrow(
        expect.objectContaining({ code: ErrorCode.CRYPTO_FAILED })
      );
      expect(() => assertValidCode("")).toThrow(
        expect.objectContaining({ code: ErrorCode.CRYPTO_FAILED })
      );
    });
  });

  describe("error usage patterns", () => {
    it("can be caught by type", () => {
      try {
        throw QError.invalidKey("bad key");
      } catch (err) {
        expect(err).toBeInstanceOf(QError);
        expect((err as QError).code).toBe(ErrorCode.INVALID_KEY);
      }
    });

    it("can be checked by code", () => {
      const err = QError.limitExceeded("too big");
      expect(err.code === ErrorCode.LIMIT_EXCEEDED).toBe(true);
    });
  });
});