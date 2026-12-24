import { Inject, Injectable } from '@nestjs/common';
import { createRequire } from 'module';
import fs from 'fs';
import path from 'path';
import { ConfigService } from '../../config/config.service';
import { resolveEmbedder } from './internal/load-embedding-config';
import { VECTOR_STORE, type VectorRecord, type VectorStore } from '../store/store.interface';
import { chunk as splitIntoChunks } from './chunker';
import {
  resolveChunker,
  resolveRagOptions,
  type ChunkerRegistry,
} from './internal/load-rag-config';
import type { Chunk, Chunker, VectorHit } from './rag.interface';

const requireRuntime = createRequire(__filename);

const TEXT_GLOB = '**/*.{txt,md,markdown}';

@Injectable()
export class RetrieverService {
  private readonly customChunkers: ChunkerRegistry = {};

  constructor(
    private readonly configService: ConfigService,
    @Inject(VECTOR_STORE) private readonly vectorStore: VectorStore,
  ) {}

  registerChunker(id: string, chunker: Chunker) {
    this.customChunkers[id] = chunker;
  }

  async ingestFromDirectory(
    directory: string,
  ): Promise<{ ingested: number; chunks: number }> {
    const root = path.resolve(directory);
    const ragOptions = resolveRagOptions(this.configService);
    const chunker = this.resolveChunkerImpl(ragOptions.chunk);

    const files = this.globTextFiles(root);
    const records: VectorRecord[] = [];

    for (const file of files) {
      const raw = await fs.promises.readFile(file, 'utf8');
      const docId = path.relative(root, file).split(path.sep).join('/');
      const meta = { docId, sourcePath: file };
      const parts = chunker.chunk(raw, meta);
      for (let index = 0; index < parts.length; index += 1) {
        const part = parts[index];
        records.push({
          id: `${docId}#${index}`,
          docId,
          text: part.text,
          embedding: [],
          meta: { ...meta, ...part.meta, chunkIndex: index },
        });
      }
    }

    if (records.length) {
      const embeddings = await resolveEmbedder(this.configService).embed(
        records.map((item) => item.text),
      );
      for (let i = 0; i < records.length; i += 1) {
        records[i].embedding = embeddings[i];
      }
      await this.vectorStore.upsert(records);
    }

    return {
      ingested: files.length,
      chunks: records.length,
    };
  }

  async retrieve(query: string, topK?: number): Promise<VectorHit[]> {
    const trimmed = query.trim();
    if (!trimmed) {
      throw new Error('query is required');
    }
    const ragOptions = resolveRagOptions(this.configService);
    const k =
      typeof topK === 'number' ? topK : ragOptions.topK ?? 5;
    const [vector] = await resolveEmbedder(this.configService).embed([trimmed]);
    if (!vector?.length) {
      throw new Error('embedding returned empty vector for query');
    }
    return this.vectorStore.query(vector, k);
  }

  private resolveChunkerImpl(
    chunkOptions: NonNullable<ReturnType<typeof resolveRagOptions>['chunk']>,
  ): Chunker {
    const defaultChunker: Chunker = {
      chunk: (text: string, meta?: Record<string, unknown>): Chunk[] =>
        splitIntoChunks(text, {
          size: chunkOptions.size,
          overlap: chunkOptions.overlap,
        }).map((item) => ({
          text: item.text,
          meta,
        })),
    };
    return resolveChunker(
      this.configService,
      this.customChunkers,
      defaultChunker,
    );
  }

  private globTextFiles(root: string): string[] {
    const { sync: globSync } = requireRuntime('glob') as {
      sync: (
        pattern: string,
        options: { cwd: string; nodir: boolean; absolute: boolean },
      ) => string[];
    };
    return globSync(TEXT_GLOB, {
      cwd: root,
      nodir: true,
      absolute: true,
    }).sort();
  }
}