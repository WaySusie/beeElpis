import { Injectable } from '@nestjs/common';
import type { McpServerToolBundle } from './mcp.loader';
import { ToolRegistryService } from '../tool/tool-registry.service';

@Injectable()
export class McpRegistryService {
  registerAll(
    toolRegistry: ToolRegistryService,
    bundles: McpServerToolBundle[],
  ): void {
    for (const bundle of bundles) {
      const registeredNames: string[] = [];
      for (const tool of bundle.tools) {
        if (tool.source !== 'mcp') {
          console.warn(
            `[mcp-registry] skipping tool "${tool.name}" without source mcp`,
          );
          continue;
        }
        const before = toolRegistry.listNames().includes(tool.name);
        toolRegistry.register(tool);
        const after = toolRegistry.listNames().includes(tool.name);
        if (!before && after) {
          registeredNames.push(tool.name);
        }
      }
      console.log(
        `[mcp-registry] server "${bundle.serverName}" registered tools (${registeredNames.length}): ${registeredNames.join(', ') || '(none)'}`,
      );
    }
  }
}