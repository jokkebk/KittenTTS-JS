const PAD = "$";
const PUNCTUATION = ";:,.!?\"' -";
const LETTERS = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz";

const SYMBOLS = `${PAD}${PUNCTUATION}${LETTERS}`;

export class TextCleaner {
  private readonly symbolToId: Map<string, number>;

  constructor() {
    this.symbolToId = new Map(Array.from(SYMBOLS).map((symbol, index) => [symbol, index]));
  }

  tokenize(input: string): number[] {
    const out: number[] = [];
    for (const symbol of input) {
      const id = this.symbolToId.get(symbol);
      if (id !== undefined) {
        out.push(id);
      }
    }
    return out;
  }
}

export function addBoundaryTokens(tokens: number[]): number[] {
  return [0, ...tokens, 10, 0];
}
