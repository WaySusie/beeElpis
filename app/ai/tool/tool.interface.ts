import type { ModuleRef } from '@nestjs/core';

export interface ToolDefinition {
  name: string;
  description: string;
  inputSchema: unknown;
  execute(input: unknown): Promise<unknown>;
  source?: 'builtin' | 'mcp';
}

export type BuiltinToolFactory = (deps: {
  moduleRef: ModuleRef;
}) => ToolDefinition;