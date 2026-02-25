import { describe, expect, it } from "vitest";
import { encodeWav16 } from "../src/wav";

describe("wav encoder", () => {
  it("writes a RIFF header", () => {
    const wav = encodeWav16(Float32Array.from([0, 0.25, -0.25]));
    const bytes = new Uint8Array(wav, 0, 4);
    expect(String.fromCharCode(...bytes)).toBe("RIFF");
  });

  it("writes expected byte length", () => {
    const wav = encodeWav16(Float32Array.from([0, 1]));
    expect(wav.byteLength).toBe(44 + 4);
  });
});
