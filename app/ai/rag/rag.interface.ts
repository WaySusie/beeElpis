export interface Chunk {
  text: string;
  meta?: Record<string, unknown>;
}

export interface Chunker {
  chunk(text: string, meta?: Record<string, unknown>): Chunk[];
}

export interface RagOptions {
  chunk?: {
    size: number;
    overlap: number;
  };
  topK?: number;
  tool?: {
    name?: string;
    description?: string;
  };
  chunker?: {
    use?: string | Chunker | (new () => Chunker);
  };
}

export type VectorHit = {
  id: string;
  docId: string;
  text: string;
  score: number;
  meta?: Record<string, unknown>;
};