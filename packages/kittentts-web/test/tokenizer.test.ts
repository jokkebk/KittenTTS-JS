import { describe, expect, it } from "vitest";
import { addBoundaryTokens, TextCleaner } from "../src/tokenizer";

describe("tokenizer", () => {
  it("tokenizes known symbols", () => {
    const cleaner = new TextCleaner();
    const tokens = cleaner.tokenize("Ab!");
    expect(tokens.length).toBe(3);
  });

  it("adds boundary tokens", () => {
    expect(addBoundaryTokens([1, 2, 3])).toEqual([0, 1, 2, 3, 10, 0]);
  });
});
