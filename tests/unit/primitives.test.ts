// Unit tests for primitives.ts

import { describe, it, expect } from "bun:test";
import { hash, random } from "../../dist/primitives.js";
import { ErrorCode } from "../../dist/errors.js";

describe("primitives.ts", () => {
  describe("hash", () => {
    it("hashes string input", () => {
      const result = hash("hello world");
      expect(result).toBeInstanceOf(Uint8Array);
      expect(result.length).toBe(48); // SHA-384 = 384 bits = 48 bytes
    });

    it("hashes Uint8Array input", () => {
      const input = new Uint8Array([1, 2, 3, 4, 5]);
      const result = hash(input);
      expect(result).toBeInstanceOf(Uint8Array);
      expect(result.length).toBe(48);
    });

    it("produces deterministic output for same input", () => {
      const a = hash("deterministic");
      const b = hash("deterministic");
      expect(a).toEqual(b);
    });

    it("produces different output for different input", () => {
      const a = hash("input a");
      const b = hash("input b");
      expect(a).not.toEqual(b);
    });

    it("handles empty string", () => {
      const result = hash("");
      expect(result.length).toBe(48);
    });

    it("handles empty Uint8Array", () => {
      const result = hash(new Uint8Array(0));
      expect(result.length).toBe(48);
    });

    it("SHA-384 known test vector (empty string)", () => {
      // SHA-384("") = 38b060a751ac96384cd9327eb1b1e36a21fdb71114be07434c0cc7bf63f6e1da274edebfe76f65fbd51ad2f14898b95b
      const expected = new Uint8Array([
        0x38, 0xb0, 0x60, 0xa7, 0x51, 0xac, 0x96, 0x38,
        0x4c, 0xd9, 0x32, 0x7e, 0xb1, 0xb1, 0xe3, 0x6a,
        0x21, 0xfd, 0xb7, 0x11, 0x14, 0xbe, 0x07, 0x43,
        0x4c, 0x0c, 0xc7, 0xbf, 0x63, 0xf6, 0xe1, 0xda,
        0x27, 0x4e, 0xde, 0xbf, 0xe7, 0x6f, 0x65, 0xfb,
        0xd5, 0x1a, 0xd2, 0xf1, 0x48, 0x98, 0xb9, 0x5b,
      ]);
      const result = hash("");
      expect(result).toEqual(expected);
    });
  });

  describe("random", () => {
    it("generates requested length", () => {
      const result = random(32);
      expect(result).toBeInstanceOf(Uint8Array);
      expect(result.length).toBe(32);
    });

    it("generates zero length", () => {
      const result = random(0);
      expect(result).toBeInstanceOf(Uint8Array);
      expect(result.length).toBe(0);
    });

    it("produces different output each call", () => {
      const a = random(32);
      const b = random(32);
      // Extremely unlikely to be equal (2^-256)
      expect(a).not.toEqual(b);
    });

    it("rejects negative length", () => {
      expect(() => random(-1)).toThrow(
        expect.objectContaining({ code: ErrorCode.INVALID_INPUT })
      );
    });

    it("rejects non-integer length", () => {
      expect(() => random(32.5)).toThrow(
        expect.objectContaining({ code: ErrorCode.INVALID_INPUT })
      );
    });

    it("rejects oversized length", () => {
      expect(() => random(1024 * 1024 + 1)).toThrow(
        expect.objectContaining({ code: ErrorCode.LIMIT_EXCEEDED })
      );
    });

    it("accepts max allowed length", () => {
      const result = random(1024 * 1024);
      expect(result.length).toBe(1024 * 1024);
    });
  });
});