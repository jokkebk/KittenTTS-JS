const SENTENCE_BREAK_REGEX = /[.!?]+/g;

export function ensurePunctuation(text: string): string {
  const trimmed = text.trim();
  if (!trimmed) {
    return trimmed;
  }

  return /[.!?,;:]$/.test(trimmed) ? trimmed : `${trimmed},`;
}

export function chunkText(text: string, maxLen = 400): string[] {
  const chunks: string[] = [];
  const sentences = text.split(SENTENCE_BREAK_REGEX);

  for (const sentence of sentences) {
    const value = sentence.trim();
    if (!value) {
      continue;
    }

    if (value.length <= maxLen) {
      chunks.push(ensurePunctuation(value));
      continue;
    }

    let current = "";
    for (const word of value.split(/\s+/)) {
      const next = current ? `${current} ${word}` : word;
      if (next.length <= maxLen) {
        current = next;
      } else {
        if (current) {
          chunks.push(ensurePunctuation(current));
        }
        current = word;
      }
    }

    if (current) {
      chunks.push(ensurePunctuation(current));
    }
  }

  return chunks;
}
