// Unit tests for bytes.ts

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
import { ErrorCode } from "../../dist/errors.js";

describe("bytes.ts", () => {
  describe("validateBytes", () => {
    it("accepts valid Uint8Array within limit", () => {
      const input = new Uint8Array([1, 2, 3]);
      const result = validateBytes(input, "test", 10);
      expect(result).toEqual(input);
    });

    it("rejects non-Uint8Array", () => {
      expect(() => validateBytes("not bytes" as any, "test", 10)).toThrow(
        expect.objectContaining({ code: ErrorCode.INVALID_INPUT })
      );
    });

    it("rejects oversized Uint8Array", () => {
      const input = new Uint8Array(100);
      expect(() => validateBytes(input, "test", 10)).toThrow(
        expect.objectContaining({ code: ErrorCode.LIMIT_EXCEEDED })
      );
    });

    it("accepts exact limit", () => {
      const input = new Uint8Array(10);
      const result = validateBytes(input, "test", 10);
      expect(result).toEqual(input);
    });

    it("accepts empty Uint8Array", () => {
      const input = new Uint8Array(0);
      const result = validateBytes(input, "test", 10);
      expect(result).toEqual(input);
    });
  });

  describe("validateMessage", () => {
    it("accepts string and encodes to UTF-8", () => {
      const result = validateMessage("hello", "test");
      expect(result).toBeInstanceOf(Uint8Array);
      expect(result).toEqual(new TextEncoder().encode("hello"));
    });

    it("accepts Uint8Array", () => {
      const input = new Uint8Array([1, 2, 3]);
      const result = validateMessage(input, "test");
      expect(result).toEqual(input);
    });

    it("rejects oversized string", () => {
      const largeString = "x".repeat(LIMITS.MESSAGE_MAX_BYTES + 1);
      expect(() => validateMessage(largeString, "test")).toThrow(
        expect.objectContaining({ code: ErrorCode.LIMIT_EXCEEDED })
      );
    });

    it("rejects oversized Uint8Array", () => {
      const input = new Uint8Array(LIMITS.MESSAGE_MAX_BYTES + 1);
      expect(() => validateMessage(input, "test")).toThrow(
        expect.objectContaining({ code: ErrorCode.LIMIT_EXCEEDED })
      );
    });

    it("accepts empty string", () => {
      const result = validateMessage("", "test");
      expect(result).toEqual(new Uint8Array(0));
    });

    it("accepts empty Uint8Array", () => {
      const result = validateMessage(new Uint8Array(0), "test");
      expect(result).toEqual(new Uint8Array(0));
    });
  });

  describe("validateDer", () => {
    it("accepts valid DER within limit", () => {
      const input = new Uint8Array(100);
      const result = validateDer(input, "test");
      expect(result).toEqual(input);
    });

    it("rejects oversized DER", () => {
      const input = new Uint8Array(LIMITS.DER_MAX_BYTES + 1);
      expect(() => validateDer(input, "test")).toThrow(
        expect.objectContaining({ code: ErrorCode.LIMIT_EXCEEDED })
      );
    });
  });

  describe("validateRandomLength", () => {
    it("accepts valid length", () => {
      const result = validateRandomLength(32);
      expect(result).toBe(32);
    });

    it("accepts zero length", () => {
      const result = validateRandomLength(0);
      expect(result).toBe(0);
    });

    it("rejects negative length", () => {
      expect(() => validateRandomLength(-1)).toThrow(
        expect.objectContaining({ code: ErrorCode.INVALID_INPUT })
      );
    });

    it("rejects non-integer length", () => {
      expect(() => validateRandomLength(32.5)).toThrow(
        expect.objectContaining({ code: ErrorCode.INVALID_INPUT })
      );
    });

    it("rejects oversized length", () => {
      expect(() => validateRandomLength(LIMITS.RANDOM_MAX_BYTES + 1)).toThrow(
        expect.objectContaining({ code: ErrorCode.LIMIT_EXCEEDED })
      );
    });
  });

  describe("snapshot", () => {
    it("copies Uint8Array", () => {
      const input = new Uint8Array([1, 2, 3]);
      const result = snapshot(input);
      expect(result).toEqual(input);
      expect(result).not.toBe(input);
    });

    it("returns new empty array for empty input", () => {
      const input = new Uint8Array(0);
      const result = snapshot(input);
      expect(result).toEqual(new Uint8Array(0));
      expect(result).not.toBe(input);
    });

    it("handles subarray correctly", () => {
      const input = new Uint8Array([1, 2, 3, 4, 5]);
      const sub = input.subarray(1, 4);
      const result = snapshot(sub);
      expect(result).toEqual(new Uint8Array([2, 3, 4]));
    });
  });

  describe("snapshotMessage", () => {
    it("encodes string", () => {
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
    it("zeroes buffer", () => {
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
      const result = concatBuffers(a, b, c);
      expect(result).toEqual(new Uint8Array([1, 2, 3, 4, 5]));
    });

    it("handles empty buffers", () => {
      const a = new Uint8Array([1, 2]);
      const b = new Uint8Array(0);
      const result = concatBuffers(a, b);
      expect(result).toEqual(new Uint8Array([1, 2]));
    });

    it("returns empty for no buffers", () => {
      const result = concatBuffers();
      expect(result).toEqual(new Uint8Array(0));
    });
  });

  describe("equalBytes", () => {
    it("returns true for equal buffers", () => {
      const a = new Uint8Array([1, 2, 3]);
      const b = new Uint8Array([1, 2, 3]);
      expect(equalBytes(a, b)).toBe(true);
    });

    it("returns false for different length", () => {
      const a = new Uint8Array([1, 2]);
      const b = new Uint8Array([1, 2, 3]);
      expect(equalBytes(a, b)).toBe(false);
    });

    it("returns false for different content", () => {
      const a = new Uint8Array([1, 2, 3]);
      const b = new Uint8Array([1, 2, 4]);
      expect(equalBytes(a, b)).toBe(false);
    });

    it("returns true for empty buffers", () => {
      const a = new Uint8Array(0);
      const b = new Uint8Array(0);
      expect(equalBytes(a, b)).toBe(true);
    });
  });
});