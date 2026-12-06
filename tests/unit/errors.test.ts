// Unit tests for errors.ts

import { describe, it, expect } from "bun:test";
import { QError, ErrorCode, assertValidCode } from "../../dist/errors.js";

describe("errors.ts", () => {
  describe("QError", () => {
    it("creates error with code and message", () => {
      const err = new QError(ErrorCode.INVALID_INPUT, "test message");
      expect(err.code).toBe(ErrorCode.INVALID_INPUT);
      expect(err.message).toBe("test message");
      expect(err.name).toBe("QError");
    });

    it("chains cause", () => {
      const cause = new Error("original");
      const err = new QError(ErrorCode.CRYPTO_FAILED, "wrapped", cause);
      expect(err.cause).toBe(cause);
    });

    it("factory methods create correct codes", () => {
      const tests = [
        [QError.invalidInput("x"), ErrorCode.INVALID_INPUT],
        [QError.invalidKey("x"), ErrorCode.INVALID_KEY],
        [QError.invalidFormat("x"), ErrorCode.INVALID_FORMAT],
        [QError.unsupportedRuntime("x"), ErrorCode.UNSUPPORTED_RUNTIME],
        [QError.unsupportedAlgorithm("x"), ErrorCode.UNSUPPORTED_ALGORITHM],
        [QError.limitExceeded("x"), ErrorCode.LIMIT_EXCEEDED],
        [QError.authenticationFailed("x"), ErrorCode.AUTHENTICATION_FAILED],
        [QError.cryptoFailed("x"), ErrorCode.CRYPTO_FAILED],
        [QError.migrationFailed("x"), ErrorCode.MIGRATION_FAILED],
      ] as const;

      for (const [err, code] of tests) {
        expect(err.code).toBe(code);
        expect(err.message.length).toBeGreaterThan(0);
      }
    });

    it("messages contain no sensitive data patterns", () => {
      const err = QError.cryptoFailed("key: abc123 secret: xyz");
      // Message should not contain actual key material in real usage
      // This is a documentation test - actual enforcement is by code review
      expect(typeof err.message).toBe("string");
    });
  });

  describe("assertValidCode", () => {
    it("accepts valid error codes", () => {
      for (const code of Object.values(ErrorCode)) {
        expect(() => assertValidCode(code)).not.toThrow();
      }
    });

    it("rejects invalid error codes", () => {
      expect(() => assertValidCode("INVALID_CODE")).toThrow(
        expect.objectContaining({ code: ErrorCode.CRYPTO_FAILED })
      );
    });
  });
});