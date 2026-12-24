import fs from 'fs';
import path from 'path';
import type { TraceRun, TraceStore } from '../store.interface';

export class FileTraceStore implements TraceStore {
  constructor(private readonly rootDir: string) {}

  private filePath(runId: string) {
    return path.join(this.rootDir, `${runId}.json`);
  }

  async save(run: TraceRun): Promise<void> {
    await fs.promises.mkdir(this.rootDir, { recursive: true });
    const file = this.filePath(run.runId);
    await fs.promises.writeFile(file, `${JSON.stringify(run, null, 2)}\n`, 'utf8');
  }

  async load(runId: string): Promise<TraceRun | null> {
    const file = this.filePath(runId);
    try {
      const raw = await fs.promises.readFile(file, 'utf8');
      return JSON.parse(raw) as TraceRun;
    } catch (err) {
      const code = (err as NodeJS.ErrnoException).code;
      if (code === 'ENOENT') {
        return null;
      }
      throw err;
    }
  }
}