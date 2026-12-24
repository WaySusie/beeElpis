import { Injectable } from '@nestjs/common';
import { ConfigService } from '../../config/config.service';
import { loadMcpConfig } from './internal/load-mcp-config';
import { McpClient } from './mcp.client';
import type { ToolDefinition } from '../tool/tool.interface';

export type McpServerToolBundle = {
  serverName: string;
  tools: ToolDefinition[];
};

export type McpLoadResult = {
  bundles: McpServerToolBundle[];
  clients: McpClient[];
};

@Injectable()
export class McpLoader {
  constructor(private readonly configService: ConfigService) {}

  async load(): Promise<McpLoadResult> {
    const config = loadMcpConfig(this.configService);
    if (!config.enabled || config.servers.length === 0) {
      return { bundles: [], clients: [] };
    }

    const projectRoot = process.cwd();
    const bundles: McpServerToolBundle[] = [];
    const clients: McpClient[] = [];

    for (const server of config.servers) {
      const client = new McpClient(server, projectRoot);
      clients.push(client);
      const serverTools: ToolDefinition[] = [];
      try {
        await client.connect();
        const descriptors = await client.listTools();
        for (const descriptor of descriptors) {
          const toolName = descriptor.name;
          serverTools.push({
            name: toolName,
            description:
              descriptor.description?.trim()
              || `MCP tool from server "${server.name}"`,
            inputSchema: descriptor.inputSchema ?? {
              type: 'object',
              properties: {},
            },
            source: 'mcp',
            async execute(input: unknown) {
              return client.callTool(toolName, input);
            },
          });
        }
        bundles.push({ serverName: server.name, tools: serverTools });
      } catch (err) {
        console.error(
          `[mcp-loader] failed to load server "${server.name}": ${
            err instanceof Error ? err.message : String(err)
          }`,
        );
        await client.close();
        const idx = clients.indexOf(client);
        if (idx >= 0) {
          clients.splice(idx, 1);
        }
      }
    }

    return { bundles, clients };
  }
}