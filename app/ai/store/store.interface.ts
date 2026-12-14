export interface TraceStep {
  [key: string]: unknown;
}

export interface TraceStore {
  append(runId: string, step: TraceStep): Promise<void>;
  list(runId: string): Promise<TraceStep[]>;
}

export interface MemoryEntry {
  [key: string]: unknown;
}

export interface MemoryStore {
  get(threadId: string): Promise<MemoryEntry[]>;
  append(threadId: string, entry: MemoryEntry): Promise<void>;
}

export interface VectorQuery {
  text: string;
  topK?: number;
  filter?: Record<string, unknown>;
}

export interface VectorMatch {
  id: string;
  score: number;
  metadata?: Record<string, unknown>;
}

export interface VectorStore {
  upsert(ids: string[], vectors: number[][], metadata?: Record<string, unknown>[]): Promise<void>;
  query(query: VectorQuery): Promise<VectorMatch[]>;
}