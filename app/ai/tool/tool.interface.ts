export interface ToolInvocationContext {
  [key: string]: unknown;
}

export interface ToolDefinition {
  name: string;
  description: string;
  inputSchema: unknown;
  invoke(input: unknown, ctx: ToolInvocationContext): Promise<unknown>;
}