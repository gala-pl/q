// Integration tests for bytes utilities

import { describe, it, expect } from "bun:test";
import {
  validateBytes,
  validateMessage,
  validateDer,
  validateRandomLength,
  snapshot,
  snapshotMessage,
  clearBuffer,
  concatBuffers,
  equalBytes,
  LIMITS,
} from "../../dist/bytes.js";
import { QError, ErrorCode } from "../../dist/errors.js";

describe("bytes integration", () => {
  describe("validateBytes", () => {
    it("accepts valid Uint8Array", () => {
      const input = new Uint8Array([1, 2, 3]);
      expect(validateBytes(input, "test", 10)).toBe(input);
    });

    it("rejects non-Uint8Array types", () => {
      const invalidInputs = [
        "string",
        123,
        null,
        undefined,
        { 0: 1, 1: 2, length: 2 },
        [1, 2, 3],
      ];
      for (const input of invalidInputs) {
        expect(() => validateBytes(input as any, "test", 10)).toThrow(
          expect.objectContaining({ code: ErrorCode.INVALID_INPUT })
        );
      }
    });

    it("enforces size limits", () => {
      const oversized = new Uint8Array(100);
      expect(() => validateBytes(oversized, "test", 10)).toThrow(
        expect.objectContaining({ code: ErrorCode.LIMIT_EXCEEDED })
      );
    });
  });

  describe("validateMessage", () => {
    it("accepts strings and converts to UTF-8", () => {
      const result = validateMessage("hello", "test");
      expect(result).toEqual(new TextEncoder().encode("hello"));
    });

    it("accepts Uint8Array directly", () => {
      const input = new Uint8Array([1, 2, 3]);
      expect(validateMessage(input, "test")).toBe(input);
    });

    it("handles empty inputs", () => {
      expect(validateMessage("", "test")).toEqual(new Uint8Array(0));
      expect(validateMessage(new Uint8Array(0), "test")).toEqual(new Uint8Array(0));
    });

    it("enforces message size limit", () => {
      const largeString = "x".repeat(LIMITS.MESSAGE_MAX_BYTES + 1);
      expect(() => validateMessage(largeString, "test")).toThrow(
        expect.objectContaining({ code: ErrorCode.LIMIT_EXCEEDED })
      );
      const largeBuffer = new Uint8Array(LIMITS.MESSAGE_MAX_BYTES + 1);
      expect(() => validateMessage(largeBuffer, "test")).toThrow(
        expect.objectContaining({ code: ErrorCode.LIMIT_EXCEEDED })
      );
    });
  });

  describe("validateDer", () => {
    it("accepts valid DER", () => {
      const input = new Uint8Array(100);
      expect(validateDer(input, "test")).toBe(input);
    });

    it("enforces DER size limit", () => {
      const oversized = new Uint8Array(LIMITS.DER_MAX_BYTES + 1);
      expect(() => validateDer(oversized, "test")).toThrow(
        expect.objectContaining({ code: ErrorCode.LIMIT_EXCEEDED })
      );
    });
  });

  describe("validateRandomLength", () => {
    it("accepts valid lengths", () => {
      expect(validateRandomLength(0)).toBe(0);
      expect(validateRandomLength(32)).toBe(32);
      expect(validateRandomLength(1024 * 1024)).toBe(1024 * 1024);
    });

    it("rejects invalid lengths", () => {
      expect(() => validateRandomLength(-1)).toThrow(expect.objectContaining({ code: ErrorCode.INVALID_INPUT }));
      expect(() => validateRandomLength(32.5)).toThrow(expect.objectContaining({ code: ErrorCode.INVALID_INPUT }));
      expect(() => validateRandomLength(1024 * 1024 + 1)).toThrow(expect.objectContaining({ code: ErrorCode.LIMIT_EXCEEDED }));
    });
  });

  describe("snapshot", () => {
    it("creates independent copy", () => {
      const original = new Uint8Array([1, 2, 3]);
      const copied = snapshot(original);
      expect(copied).toEqual(original);
      expect(copied).not.toBe(original);
      // Mutation doesn't affect original
      copied[0] = 99;
      expect(original[0]).toBe(1);
    });

    it("handles empty arrays", () => {
      const result = snapshot(new Uint8Array(0));
      expect(result).toEqual(new Uint8Array(0));
    });

    it("correctly handles subarray views", () => {
      const original = new Uint8Array([1, 2, 3, 4, 5]);
      const view = original.subarray(1, 4);
      const copied = snapshot(view);
      expect(copied).toEqual(new Uint8Array([2, 3, 4]));
    });
  });

  describe("snapshotMessage", () => {
    it("encodes strings", () => {
      const result = snapshotMessage("hello");
      expect(result).toEqual(new TextEncoder().encode("hello"));
    });

    it("copies Uint8Array", () => {
      const input = new Uint8Array([1, 2, 3]);
      const result = snapshotMessage(input);
      expect(result).toEqual(input);
      expect(result).not.toBe(input);
    });
  });

  describe("clearBuffer", () => {
    it("zeroes buffer contents", () => {
      const buf = new Uint8Array([1, 2, 3, 4, 5]);
      clearBuffer(buf);
      expect(buf).toEqual(new Uint8Array(5));
    });

    it("handles empty buffer", () => {
      const buf = new Uint8Array(0);
      clearBuffer(buf);
      expect(buf).toEqual(new Uint8Array(0));
    });
  });

  describe("concatBuffers", () => {
    it("concatenates multiple buffers", () => {
      const a = new Uint8Array([1, 2]);
      const b = new Uint8Array([3, 4]);
      const c = new Uint8Array([5]);
      expect(concatBuffers(a, b, c)).toEqual(new Uint8Array([1, 2, 3, 4, 5]));
    });

    it("handles empty buffers", () => {
      const a = new Uint8Array([1, 2]);
      const b = new Uint8Array(0);
      expect(concatBuffers(a, b)).toEqual(new Uint8Array([1, 2]));
    });

    it("returns empty for no arguments", () => {
      expect(concatBuffers()).toEqual(new Uint8Array(0));
    });
  });

  describe("equalBytes", () => {
    it("returns true for equal buffers", () => {
      const a = new Uint8Array([1, 2, 3]);
      const b = new Uint8Array([1, 2, 3]);
      expect(equalBytes(a, b)).toBe(true);
    });

    it("returns false for different lengths", () => {
      expect(equalBytes(new Uint8Array([1, 2]), new Uint8Array([1, 2, 3]))).toBe(false);
    });

    it("returns false for different content", () => {
      expect(equalBytes(new Uint8Array([1, 2, 3]), new Uint8Array([1, 2, 4]))).toBe(false);
    });

    it("returns true for empty buffers", () => {
      expect(equalBytes(new Uint8Array(0), new Uint8Array(0))).toBe(true);
    });
  });
});