import type { Chunk } from './rag.interface';

export type ChunkTextOptions = {
  size: number;
  overlap: number;
};

export function chunk(text: string, options: ChunkTextOptions): Chunk[] {
  const normalized = text.replace(/\r\n/g, '\n');
  if (!normalized.trim()) {
    return [];
  }

  const size = Math.max(1, Math.floor(options.size));
  const overlap = Math.max(0, Math.min(Math.floor(options.overlap), size - 1));
  const step = size - overlap;

  const chunks: Chunk[] = [];
  for (let start = 0; start < normalized.length; start += step) {
    const slice = normalized.slice(start, start + size).trim();
    if (!slice) {
      if (start + size >= normalized.length) {
        break;
      }
      continue;
    }
    chunks.push({ text: slice });
    if (start + size >= normalized.length) {
      break;
    }
  }
  return chunks;
}