import fs from 'fs';
import path from 'path';
import type { VectorQueryHit, VectorRecord, VectorStore } from '../store.interface';

type PersistedIndex = {
  records: VectorRecord[];
};

function cosineSimilarity(a: number[], b: number[]): number {
  if (a.length !== b.length || a.length === 0) {
    return 0;
  }
  let dot = 0;
  let normA = 0;
  let normB = 0;
  for (let i = 0; i < a.length; i += 1) {
    dot += a[i] * b[i];
    normA += a[i] * a[i];
    normB += b[i] * b[i];
  }
  if (normA === 0 || normB === 0) {
    return 0;
  }
  return dot / (Math.sqrt(normA) * Math.sqrt(normB));
}

export class FileVectorStore implements VectorStore {
  private readonly indexFile: string;

  constructor(rootDir: string) {
    this.indexFile = path.join(rootDir, 'index.json');
  }

  async upsert(records: VectorRecord[]): Promise<void> {
    if (!records.length) {
      return;
    }
    const index = await this.loadIndex();
    const byId = new Map(index.records.map((item) => [item.id, item]));
    for (const record of records) {
      byId.set(record.id, record);
    }
    index.records = [...byId.values()];
    await this.saveIndex(index);
  }

  async query(embedding: number[], topK: number): Promise<VectorQueryHit[]> {
    const index = await this.loadIndex();
    const ranked = index.records
      .map((record) => ({
        id: record.id,
        docId: record.docId,
        text: record.text,
        score: cosineSimilarity(embedding, record.embedding),
        meta: record.meta,
      }))
      .sort((a, b) => b.score - a.score)
      .slice(0, Math.max(0, topK));
    return ranked;
  }

  private async loadIndex(): Promise<PersistedIndex> {
    try {
      const raw = await fs.promises.readFile(this.indexFile, 'utf8');
      const parsed = JSON.parse(raw) as PersistedIndex;
      if (!Array.isArray(parsed.records)) {
        return { records: [] };
      }
      return parsed;
    } catch (err) {
      const code = (err as NodeJS.ErrnoException).code;
      if (code === 'ENOENT') {
        return { records: [] };
      }
      throw err;
    }
  }

  private async saveIndex(index: PersistedIndex): Promise<void> {
    await fs.promises.mkdir(path.dirname(this.indexFile), { recursive: true });
    await fs.promises.writeFile(
      this.indexFile,
      `${JSON.stringify(index)}\n`,
      'utf8',
    );
  }
}