import { describe, expect, it } from "vitest";
import { addBoundaryTokens, basicEnglishTokenize, normalizePhonemesForTokenizer, TextCleaner } from "../src/tokenizer";

describe("tokenizer", () => {
  it("tokenizes known symbols", () => {
    const cleaner = new TextCleaner();
    const tokens = cleaner.tokenize("Ab!");
    expect(tokens.length).toBe(3);
  });

  it("adds boundary tokens", () => {
    expect(addBoundaryTokens([1, 2, 3])).toEqual([0, 1, 2, 3, 10, 0]);
  });

  it("tokenizes phoneme string with punctuation spacing like python", () => {
    const tokens = basicEnglishTokenize("həˈloʊ, wɝːld!");
    expect(tokens).toEqual(["həˈloʊ", ",", "wɝːld", "!"]);
    expect(normalizePhonemesForTokenizer("həˈloʊ, wɝːld!")).toBe("həˈloʊ , wɝːld !");
  });
});
