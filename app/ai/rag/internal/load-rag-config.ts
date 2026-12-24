import path from 'path';
import { ConfigService } from '../../../config/config.service';
import type { Chunker, RagOptions } from '../rag.interface';

export const FRAMEWORK_RAG_DEFAULTS: Required<
  Pick<RagOptions, 'chunk' | 'topK' | 'tool'>
> = {
  chunk: {
    size: 800,
    overlap: 120,
  },
  topK: 5,
  tool: {
    name: 'retrieve',
    description:
      '从私有知识库检索相关片段；回答必须引用返回的 docId/text',
  },
};

const DEFAULT_VECTOR_FIXTURES_REL = './data/rag/fixtures';

export type ChunkerRegistry = Record<string, Chunker>;

function isChunker(value: unknown): value is Chunker {
  return (
    typeof value === 'object'
    && value !== null
    && typeof (value as Chunker).chunk === 'function'
  );
}

export type ResolvedRagOptions = RagOptions & {
  chunk: { size: number; overlap: number };
  topK: number;
  tool: { name: string; description: string };
};

export function resolveRagOptions(
  configService: ConfigService,
): ResolvedRagOptions {
  const ai = configService.get('ai');
  const rag =
    ai?.rag && typeof ai.rag === 'object'
      ? (ai.rag as RagOptions)
      : {};

  const chunkFromConfig = rag.chunk;
  const chunk = {
    size:
      typeof chunkFromConfig?.size === 'number'
        ? chunkFromConfig.size
        : FRAMEWORK_RAG_DEFAULTS.chunk.size,
    overlap:
      typeof chunkFromConfig?.overlap === 'number'
        ? chunkFromConfig.overlap
        : FRAMEWORK_RAG_DEFAULTS.chunk.overlap,
  };

  const topK =
    typeof rag.topK === 'number' ? rag.topK : FRAMEWORK_RAG_DEFAULTS.topK;

  const tool = {
    name:
      typeof rag.tool?.name === 'string' && rag.tool.name.trim()
        ? rag.tool.name.trim()
        : FRAMEWORK_RAG_DEFAULTS.tool.name!,
    description:
      typeof rag.tool?.description === 'string' && rag.tool.description.trim()
        ? rag.tool.description.trim()
        : FRAMEWORK_RAG_DEFAULTS.tool.description!,
  };

  return {
    chunk,
    topK,
    tool,
    chunker: rag.chunker,
  };
}

export function resolveRagFixturesPath(configService: ConfigService): string {
  const ai = configService.get('ai');
  const storeVector = ai?.store?.vector;

  if (storeVector && typeof storeVector === 'object') {
    const fixturesPath = (storeVector as { fixturesPath?: unknown })
      .fixturesPath;
    if (typeof fixturesPath === 'string' && fixturesPath.trim()) {
      return path.resolve(process.cwd(), fixturesPath.trim());
    }
  }

  const ragFixtures = ai?.rag?.fixtures;
  if (ragFixtures && typeof ragFixtures === 'object') {
    const configured = (ragFixtures as { path?: unknown }).path;
    if (typeof configured === 'string' && configured.trim()) {
      return path.resolve(process.cwd(), configured.trim());
    }
  }

  return path.resolve(process.cwd(), DEFAULT_VECTOR_FIXTURES_REL);
}

function resolveConfiguredChunker(
  use: string | Chunker | (new () => Chunker),
  registry: ChunkerRegistry,
): Chunker {
  if (typeof use === 'string') {
    const chunker = registry[use];
    if (!chunker) {
      throw new Error(`Chunker "${use}" is not registered`);
    }
    return chunker;
  }
  if (typeof use === 'function') {
    const instance = new use();
    if (!isChunker(instance)) {
      throw new Error('chunker.use class does not implement Chunker');
    }
    return instance;
  }
  if (isChunker(use)) {
    return use;
  }
  throw new Error('ai.rag.chunker.use is not a valid Chunker');
}

export function resolveChunker(
  configService: ConfigService,
  registry: ChunkerRegistry = {},
  defaultChunker: Chunker,
): Chunker {
  const ai = configService.get('ai');
  const use = ai?.rag?.chunker?.use;
  if (!use) {
    return defaultChunker;
  }
  return resolveConfiguredChunker(use, registry);
}