// Integration tests for primitives

import { describe, it, expect } from "bun:test";
import { hash, random } from "../../dist/primitives.js";
import { sha384Vectors } from "../fixtures/crypto.js";
import { QError, ErrorCode } from "../../dist/errors.js";

describe("primitives integration", () => {
  describe("hash", () => {
    it("matches NIST SHA-384 test vectors", () => {
      for (const vector of sha384Vectors) {
        const result = hash(vector.input);
        expect(result).toEqual(vector.expected);
      }
    });

    it("produces consistent output for same input", () => {
      const input = "test message for consistency";
      const a = hash(input);
      const b = hash(input);
      expect(a).toEqual(b);
    });

    it("produces different output for different inputs", () => {
      const a = hash("message 1");
      const b = hash("message 2");
      expect(a).not.toEqual(b);
    });

    it("handles various input types", () => {
      const stringResult = hash("hello");
      const bufferResult = hash(new TextEncoder().encode("hello"));
      expect(stringResult).toEqual(bufferResult);
    });

    it("handles large inputs", () => {
      const largeInput = "x".repeat(1024 * 1024); // 1MB
      const result = hash(largeInput);
      expect(result.length).toBe(48);
    });

    it("handles Unicode input", () => {
      const unicodeInput = "Hello 世界 🌍";
      const result = hash(unicodeInput);
      expect(result.length).toBe(48);
    });
  });

  describe("random", () => {
    it("generates requested byte lengths", () => {
      for (const length of [0, 1, 16, 32, 64, 256, 1024]) {
        const result = random(length);
        expect(result.length).toBe(length);
      }
    });

    it("produces different output on each call", () => {
      const a = random(64);
      const b = random(64);
      expect(a).not.toEqual(b);
    });

    it("rejects invalid lengths", () => {
      expect(() => random(-1)).toThrow(expect.objectContaining({ code: ErrorCode.INVALID_INPUT }));
      expect(() => random(32.5)).toThrow(expect.objectContaining({ code: ErrorCode.INVALID_INPUT }));
      expect(() => random(1024 * 1024 + 1)).toThrow(expect.objectContaining({ code: ErrorCode.LIMIT_EXCEEDED }));
    });

    it("accepts maximum allowed length", () => {
      const result = random(1024 * 1024);
      expect(result.length).toBe(1024 * 1024);
    });

    it("output has high entropy (basic check)", () => {
      const sample = random(10000);
      const freq = new Array(256).fill(0);
      for (const byte of sample) {
        freq[byte]++;
      }
      // Check no byte value dominates (simple entropy proxy)
      const maxFreq = Math.max(...freq);
      const avgFreq = 10000 / 256;
      expect(maxFreq).toBeLessThan(avgFreq * 3); // No value should appear 3x average
    });
  });
});