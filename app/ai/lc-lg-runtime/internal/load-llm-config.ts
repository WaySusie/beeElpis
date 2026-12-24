import { ChatOpenAI } from '@langchain/openai';
import { ConfigService } from '../../../config/config.service';
import type { LlmProvider } from '../../contracts';

export type LlmModelConfig = {
  provider?: string;
  use?: string | LlmProvider | (new () => LlmProvider);
  baseURL?: string;
  model?: string;
  apiKey?: string;
};

export type LlmRuntimeConfig = {
  default: string;
  models: Record<string, LlmModelConfig>;
};

export type LlmProviderRegistry = Record<string, LlmProvider>;

const PLACEHOLDER_API_KEYS = new Set(['xxxx', '']);

export type ResolvedLlm =
  | { kind: 'langchain'; model: ChatOpenAI }
  | { kind: 'custom'; provider: LlmProvider };

export function loadLlmConfig(configService: ConfigService): LlmRuntimeConfig {
  const ai = configService.get('ai');
  const llm = ai?.llm;
  if (!llm || typeof llm !== 'object') {
    throw new Error('ai.llm is not configured');
  }
  if (!llm.default || typeof llm.default !== 'string') {
    throw new Error('ai.llm.default is not configured');
  }
  if (!llm.models || typeof llm.models !== 'object') {
    throw new Error('ai.llm.models is not configured');
  }
  return llm as LlmRuntimeConfig;
}

function isLlmProvider(value: unknown): value is LlmProvider {
  return (
    typeof value === 'object'
    && value !== null
    && typeof (value as LlmProvider).chat === 'function'
  );
}

function resolveConfiguredUse(
  modelKey: string,
  use: string | LlmProvider | (new () => LlmProvider),
  registry: LlmProviderRegistry,
): LlmProvider {
  if (typeof use === 'string') {
    const provider = registry[use];
    if (!provider) {
      throw new Error(`LlmProvider "${use}" is not registered`);
    }
    return provider;
  }
  if (typeof use === 'function') {
    return new use();
  }
  if (isLlmProvider(use)) {
    return use;
  }
  throw new Error(`ai.llm.models.${modelKey}.use is not a valid LlmProvider`);
}

function assertApiKey(modelKey: string, apiKey: unknown): string {
  if (typeof apiKey !== 'string' || PLACEHOLDER_API_KEYS.has(apiKey.trim())) {
    throw new Error(
      `ai.llm.models.${modelKey}.apiKey is missing or still placeholder; set it in config.local.js`,
    );
  }
  return apiKey;
}

function buildLangChainModel(
  modelKey: string,
  entry: LlmModelConfig,
): ChatOpenAI {
  const apiKey = assertApiKey(modelKey, entry.apiKey);
  if (!entry.baseURL || !entry.model) {
    throw new Error(
      `ai.llm.models.${modelKey} requires baseURL and model for openai-compatible provider`,
    );
  }
  const baseURL = entry.baseURL.replace(/\/+$/, '');
  return new ChatOpenAI({
    model: entry.model,
    apiKey,
    configuration: { baseURL },
    temperature: 0,
  });
}

export function resolveLlm(
  configService: ConfigService,
  modelName?: string,
  registry: LlmProviderRegistry = {},
): ResolvedLlm {
  const llm = loadLlmConfig(configService);
  const key = modelName ?? llm.default;
  const entry = llm.models[key];
  if (!entry) {
    throw new Error(`ai.llm.models.${key} is not configured`);
  }

  if (entry.use) {
    return {
      kind: 'custom',
      provider: resolveConfiguredUse(key, entry.use, registry),
    };
  }

  const providerKind = entry.provider;
  if (providerKind === 'openai-compatible') {
    return {
      kind: 'langchain',
      model: buildLangChainModel(key, entry),
    };
  }

  throw new Error(
    `Unsupported ai.llm.models.${key} provider (expected use or provider: openai-compatible)`,
  );
}