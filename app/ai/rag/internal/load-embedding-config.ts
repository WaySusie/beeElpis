import { OpenAIEmbeddings } from '@langchain/openai';
import { ConfigService } from '../../../config/config.service';
import type { EmbeddingProvider } from '../../contracts';

export type EmbeddingModelConfig = {
  provider?: string;
  use?: string | EmbeddingProvider | (new () => EmbeddingProvider);
  baseURL?: string;
  model?: string;
  apiKey?: string;
};

export type EmbeddingRuntimeConfig = {
  default: string;
  models: Record<string, EmbeddingModelConfig>;
};

export type EmbeddingProviderRegistry = Record<string, EmbeddingProvider>;

export type Embedder = {
  embed(texts: string[]): Promise<number[][]>;
};

const PLACEHOLDER_API_KEYS = new Set(['xxxx', '']);

export function loadEmbeddingConfig(
  configService: ConfigService,
): EmbeddingRuntimeConfig {
  const ai = configService.get('ai');
  const embedding = ai?.embedding;
  if (!embedding || typeof embedding !== 'object') {
    throw new Error('ai.embedding is not configured');
  }
  if (!embedding.default || typeof embedding.default !== 'string') {
    throw new Error('ai.embedding.default is not configured');
  }
  if (!embedding.models || typeof embedding.models !== 'object') {
    throw new Error('ai.embedding.models is not configured');
  }
  return embedding as EmbeddingRuntimeConfig;
}

function isEmbeddingProvider(value: unknown): value is EmbeddingProvider {
  return (
    typeof value === 'object'
    && value !== null
    && typeof (value as EmbeddingProvider).embed === 'function'
  );
}

function resolveConfiguredUse(
  modelKey: string,
  use: string | EmbeddingProvider | (new () => EmbeddingProvider),
  registry: EmbeddingProviderRegistry,
): EmbeddingProvider {
  if (typeof use === 'string') {
    const provider = registry[use];
    if (!provider) {
      throw new Error(`EmbeddingProvider "${use}" is not registered`);
    }
    return provider;
  }
  if (typeof use === 'function') {
    return new use();
  }
  if (isEmbeddingProvider(use)) {
    return use;
  }
  throw new Error(
    `ai.embedding.models.${modelKey}.use is not a valid EmbeddingProvider`,
  );
}

function assertApiKey(modelKey: string, apiKey: unknown): string {
  if (typeof apiKey !== 'string' || PLACEHOLDER_API_KEYS.has(apiKey.trim())) {
    throw new Error(
      `ai.embedding.models.${modelKey}.apiKey is missing or still placeholder; set it in config.local.js`,
    );
  }
  return apiKey;
}

export function resolveEmbedder(
  configService: ConfigService,
  modelKey?: string,
  registry: EmbeddingProviderRegistry = {},
): Embedder {
  const embedding = loadEmbeddingConfig(configService);
  const key = modelKey ?? embedding.default;
  const entry = embedding.models[key];
  if (!entry) {
    throw new Error(`ai.embedding.models.${key} is not configured`);
  }

  if (entry.use) {
    const provider = resolveConfiguredUse(key, entry.use, registry);
    return {
      embed: (texts) => provider.embed(texts),
    };
  }

  const providerKind = entry.provider;
  if (
    providerKind === 'openai-compatible'
    || providerKind === 'dashscope-compatible'
  ) {
    const apiKey = assertApiKey(key, entry.apiKey);
    if (!entry.baseURL || !entry.model) {
      throw new Error(
        `ai.embedding.models.${key} requires baseURL and model for compatible embedding provider`,
      );
    }
    const baseURL = entry.baseURL.replace(/\/+$/, '');
    const embeddings = new OpenAIEmbeddings({
      apiKey,
      model: entry.model,
      configuration: { baseURL },
    });
    return {
      embed: async (texts) => embeddings.embedDocuments(texts),
    };
  }

  throw new Error(
    `Unsupported ai.embedding.models.${key} provider (expected use or provider: openai-compatible | dashscope-compatible)`,
  );
}