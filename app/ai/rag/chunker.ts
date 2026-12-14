export interface ChunkerOptions {
  [key: string]: unknown;
}

export type Chunker = (input: string, options?: ChunkerOptions) => string[];