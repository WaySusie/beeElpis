import fs from 'fs';
import path from 'path';
import type { MemoryStore, ThreadCheckpoint } from '../store.interface';

export class FileMemoryStore implements MemoryStore {
  constructor(private readonly rootDir: string) {}

  private filePath(threadId: string) {
    return path.join(this.rootDir, `${threadId}.json`);
  }

  async save(checkpoint: ThreadCheckpoint): Promise<void> {
    await fs.promises.mkdir(this.rootDir, { recursive: true });
    const file = this.filePath(checkpoint.threadId);
    await fs.promises.writeFile(
      file,
      `${JSON.stringify(checkpoint)}\n`,
      'utf8',
    );
  }

  async load(threadId: string): Promise<ThreadCheckpoint | null> {
    const file = this.filePath(threadId);
    try {
      const raw = await fs.promises.readFile(file, 'utf8');
      const parsed = JSON.parse(raw) as ThreadCheckpoint;
      if (
        typeof parsed.threadId !== 'string'
        || !Array.isArray(parsed.messages)
      ) {
        return null;
      }
      return parsed;
    } catch (err) {
      const code = (err as NodeJS.ErrnoException).code;
      if (code === 'ENOENT') {
        return null;
      }
      throw err;
    }
  }

  async delete(threadId: string): Promise<void> {
    const file = this.filePath(threadId);
    try {
      await fs.promises.unlink(file);
    } catch (err) {
      const code = (err as NodeJS.ErrnoException).code;
      if (code === 'ENOENT') {
        return;
      }
      throw err;
    }
  }
}