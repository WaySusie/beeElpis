import { Injectable } from '@nestjs/common';
import { randomUUID } from 'crypto';
import { ConfigService } from '../../config/config.service';
import type { MemoryEntry, ThreadCheckpoint } from '../store/store.interface';
import type { LlmMessage } from '../contracts';
import { resolveMemoryMaxTurns } from './internal/load-memory-config';

@Injectable()
export class ThreadService {
  constructor(private readonly configService: ConfigService) {}

  createThread(): string {
    return randomUUID();
  }

  ensureThread(threadId?: string): string {
    const trimmed =
      typeof threadId === 'string' ? threadId.trim() : '';
    if (trimmed) {
      return trimmed;
    }
    return this.createThread();
  }

  buildContextMessages(checkpoint: ThreadCheckpoint): LlmMessage[] {
    return checkpoint.messages.map((entry) => ({
      role: entry.role,
      content: entry.content,
    }));
  }

  truncate(messages: MemoryEntry[], maxTurns?: number): MemoryEntry[] {
    const limit =
      typeof maxTurns === 'number' && maxTurns > 0
        ? Math.floor(maxTurns)
        : resolveMemoryMaxTurns(this.configService);
    if (messages.length <= limit) {
      return messages;
    }
    return messages.slice(-limit);
  }

  appendTurn(
    checkpoint: ThreadCheckpoint,
    user: string,
    assistant: string,
  ): ThreadCheckpoint {
    return {
      threadId: checkpoint.threadId,
      messages: [
        ...checkpoint.messages,
        { role: 'user', content: user },
        { role: 'assistant', content: assistant },
      ],
      updatedAt: Date.now(),
    };
  }
}