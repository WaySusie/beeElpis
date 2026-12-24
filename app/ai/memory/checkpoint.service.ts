import { Inject, Injectable } from '@nestjs/common';
import {
  MEMORY_STORE,
  type MemoryStore,
  type ThreadCheckpoint,
} from '../store/store.interface';

@Injectable()
export class CheckpointService {
  constructor(
    @Inject(MEMORY_STORE) private readonly memoryStore: MemoryStore,
  ) {}

  load(threadId: string): Promise<ThreadCheckpoint | null> {
    return this.memoryStore.load(threadId);
  }

  save(checkpoint: ThreadCheckpoint): Promise<void> {
    return this.memoryStore.save(checkpoint);
  }
}