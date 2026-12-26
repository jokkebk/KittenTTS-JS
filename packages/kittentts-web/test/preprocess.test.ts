import { describe, expect, it } from "vitest";
import { chunkText, ensurePunctuation, TextPreprocessor } from "../src/preprocess";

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

  it("drops punctuation-only fragments left by sentence splitting", () => {
    expect(chunkText('A question? ”')).toEqual(["A question,"]);
  });

  it("normalizes text with contraction and leading decimal handling", () => {
    const preprocessor = new TextPreprocessor({ removePunctuation: false });
    const out = preprocessor.process("I can't pay .5 now. Email me at test@example.com");
    expect(out).toBe("i cannot pay 0.5 now. email me at");
  });
});
