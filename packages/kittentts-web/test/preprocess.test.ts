import { describe, expect, it } from "vitest";
import { chunkText, ensurePunctuation } from "../src/preprocess";

describe("preprocess", () => {
  it("appends punctuation when missing", () => {
    expect(ensurePunctuation("Hello world")).toBe("Hello world,");
  });

  it("splits long text into bounded chunks", () => {
    const input = "one two three four five six seven";
    const chunks = chunkText(input, 10);
    expect(chunks.length).toBeGreaterThan(1);
    expect(chunks.every((chunk) => chunk.length <= 11)).toBe(true);
  });
});
