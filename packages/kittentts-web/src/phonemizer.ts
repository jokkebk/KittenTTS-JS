export interface Phonemizer {
  phonemize(text: string): Promise<string>;
}

class GraphemePhonemizer implements Phonemizer {
  async phonemize(text: string): Promise<string> {
    // Placeholder fallback before adding eSpeak-WASM integration.
    return text;
  }
}

export async function createPhonemizer(): Promise<Phonemizer> {
  return new GraphemePhonemizer();
}
