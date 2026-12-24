export type McpConfig = {
  enabled?: boolean;
  servers: McpServerConfig[];
};

export type McpServerConfig = {
  name: string;
  timeoutMs?: number;
  /** stdio 本地拉起（与 url 二选一） */
  command?: string;
  args?: string[];
  env?: Record<string, string>;
  cwd?: string;
  /** 远程已有服务（与 command 二选一） */
  url?: string;
  headers?: Record<string, string>;
};

export type McpToolDescriptor = {
  name: string;
  description?: string;
  inputSchema?: unknown;
};

export class McpSerializableError extends Error {
  readonly type = 'mcp_error';

  constructor(message: string) {
    super(message);
    this.name = 'McpSerializableError';
  }

  toJSON() {
    return {
      type: this.type,
      name: this.name,
      message: this.message,
    };
  }
}