import { ConfigService } from '../../../config/config.service';
import { resolveRagOptions } from '../../rag/internal/load-rag-config';
import { RetrieverService } from '../../rag/retriever.service';
import type { BuiltinToolFactory } from '../tool.interface';

type RetrieveInput = {
  query?: unknown;
};

const retrieveTool: BuiltinToolFactory = ({ moduleRef }) => {
  const configService = moduleRef.get(ConfigService, { strict: false });
  const ragOptions = resolveRagOptions(configService);
  const toolName = ragOptions.tool?.name ?? 'retrieve';
  const toolDescription =
    ragOptions.tool?.description
    ?? '从私有知识库检索相关片段；回答必须引用返回的 docId/text';

  return {
    name: toolName,
    description: toolDescription,
    source: 'builtin' as const,
    inputSchema: {
      type: 'object',
      properties: {
        query: {
          type: 'string',
          description: 'Natural language search query',
        },
      },
      required: ['query'],
    },
    async execute(input: unknown) {
      const payload = input as RetrieveInput;
      const query =
        typeof payload.query === 'string' ? payload.query.trim() : '';
      if (!query) {
        throw new Error('query is required');
      }
      const retriever = moduleRef.get(RetrieverService, { strict: false });
      const hits = await retriever.retrieve(query);
      return { hits };
    },
  };
};

export default retrieveTool;