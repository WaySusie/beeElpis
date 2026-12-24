import { spawn, type ChildProcessWithoutNullStreams } from 'child_process';
import { createInterface } from 'readline';
import type { McpServerConfig, McpToolDescriptor } from './mcp.types';
import { McpSerializableError } from './mcp.types';

const MCP_PROTOCOL_VERSION = '2025-03-26';
const DEFAULT_TIMEOUT_MS = 60_000;

type JsonRpcId = number | string;

type JsonRpcResponse = {
  jsonrpc: '2.0';
  id: JsonRpcId;
  result?: unknown;
  error?: { code: number; message: string; data?: unknown };
};

type TransportMode = 'stdio' | 'http';

export class McpClient {
  readonly serverName: string;

  private readonly config: McpServerConfig;
  private readonly projectRoot: string;
  private readonly mode: TransportMode;

  private nextId = 1;
  private connected = false;
  private closed = false;

  private child: ChildProcessWithoutNullStreams | null = null;
  private pending = new Map<
    JsonRpcId,
    {
      resolve: (value: unknown) => void;
      reject: (err: Error) => void;
      timer: ReturnType<typeof setTimeout>;
    }
  >();

  private httpUrl: string | null = null;
  private httpHeaders: Record<string, string> = {};
  private sessionId: string | null = null;

  constructor(config: McpServerConfig, projectRoot: string = process.cwd()) {
    this.config = config;
    this.serverName = config.name;
    this.projectRoot = projectRoot;
    this.mode = config.command ? 'stdio' : 'http';
    if (this.mode === 'http' && config.url) {
      this.httpUrl = config.url;
      this.httpHeaders = { ...(config.headers ?? {}) };
    }
  }

  async connect(): Promise<void> {
    if (this.connected) {
      return;
    }
    if (this.closed) {
      throw new McpSerializableError(`MCP client "${this.serverName}" is closed`);
    }

    if (this.mode === 'stdio') {
      await this.connectStdio();
    } else {
      await this.connectHttp();
    }
    this.connected = true;
  }

  async listTools(): Promise<McpToolDescriptor[]> {
    const result = (await this.request('tools/list', {})) as {
      tools?: McpToolDescriptor[];
    };
    if (!result?.tools || !Array.isArray(result.tools)) {
      return [];
    }
    return result.tools.filter(
      (tool): tool is McpToolDescriptor =>
        typeof tool?.name === 'string' && tool.name.trim() !== '',
    );
  }

  async callTool(name: string, args: unknown): Promise<unknown> {
    const argumentsPayload =
      args && typeof args === 'object' && !Array.isArray(args)
        ? args
        : {};
    return this.request('tools/call', {
      name,
      arguments: argumentsPayload,
    });
  }

  async close(): Promise<void> {
    if (this.closed) {
      return;
    }
    this.closed = true;
    this.connected = false;

    for (const [id, entry] of this.pending) {
      clearTimeout(entry.timer);
      entry.reject(
        new McpSerializableError(
          `MCP client "${this.serverName}" closed (pending request ${id})`,
        ),
      );
    }
    this.pending.clear();

    if (this.child) {
      const proc = this.child;
      this.child = null;
      if (!proc.killed) {
        proc.kill();
      }
    }
    this.sessionId = null;
  }

  private timeoutMs(): number {
    return this.config.timeoutMs ?? DEFAULT_TIMEOUT_MS;
  }

  private async connectStdio(): Promise<void> {
    const command = this.config.command;
    if (!command) {
      throw new McpSerializableError(
        `MCP server "${this.serverName}" missing command for stdio transport`,
      );
    }

    const cwd = this.config.cwd ?? this.projectRoot;
    const child = spawn(command, this.config.args ?? [], {
      cwd,
      env: { ...process.env, ...(this.config.env ?? {}) },
      stdio: ['pipe', 'pipe', 'pipe'],
    });
    this.child = child;

    child.stderr.on('data', (chunk: Buffer) => {
      const text = chunk.toString('utf8').trim();
      if (text) {
        console.error(`[mcp:${this.serverName}] stderr: ${text}`);
      }
    });

    child.on('error', (err) => {
      this.failAllPending(
        new McpSerializableError(
          `MCP server "${this.serverName}" process error: ${err.message}`,
        ),
      );
    });

    child.on('exit', (code, signal) => {
      this.failAllPending(
        new McpSerializableError(
          `MCP server "${this.serverName}" exited (code=${code ?? 'null'}, signal=${signal ?? 'null'})`,
        ),
      );
      this.child = null;
      this.connected = false;
    });

    const rl = createInterface({ input: child.stdout });
    rl.on('line', (line) => {
      const trimmed = line.trim();
      if (!trimmed) {
        return;
      }
      let parsed: unknown;
      try {
        parsed = JSON.parse(trimmed);
      } catch {
        console.error(
          `[mcp:${this.serverName}] non-JSON stdout line: ${trimmed.slice(0, 200)}`,
        );
        return;
      }
      if (
        parsed
        && typeof parsed === 'object'
        && 'id' in parsed
        && (parsed as { id?: unknown }).id !== undefined
      ) {
        this.dispatchResponse(parsed as JsonRpcResponse);
      }
    });

    await this.handshake();
  }

  private async connectHttp(): Promise<void> {
    if (!this.httpUrl) {
      throw new McpSerializableError(
        `MCP server "${this.serverName}" missing url for HTTP transport`,
      );
    }
    await this.handshake();
  }

  private async handshake(): Promise<void> {
    await this.request('initialize', {
      protocolVersion: MCP_PROTOCOL_VERSION,
      capabilities: {},
      clientInfo: { name: 'beeElpis', version: '1.0.0' },
    });
    await this.notify('notifications/initialized', {});
  }

  private async request(method: string, params: unknown): Promise<unknown> {
    const id = this.nextId++;
    const payload = {
      jsonrpc: '2.0' as const,
      id,
      method,
      params,
    };

    if (this.mode === 'stdio') {
      return this.requestStdio(id, payload);
    }
    return this.requestHttp(id, payload);
  }

  private async notify(method: string, params: unknown): Promise<void> {
    const payload = {
      jsonrpc: '2.0' as const,
      method,
      params,
    };
    if (this.mode === 'stdio') {
      this.writeStdioLine(JSON.stringify(payload));
      return;
    }
    await this.postHttp(payload, false);
  }

  private requestStdio(
    id: JsonRpcId,
    payload: Record<string, unknown>,
  ): Promise<unknown> {
    if (!this.child?.stdin.writable) {
      return Promise.reject(
        new McpSerializableError(
          `MCP server "${this.serverName}" stdio is not writable`,
        ),
      );
    }

    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => {
        this.pending.delete(id);
        reject(
          new McpSerializableError(
            `MCP request timed out (${this.timeoutMs()}ms): ${payload.method}`,
          ),
        );
      }, this.timeoutMs());

      this.pending.set(id, { resolve, reject, timer });
      try {
        this.writeStdioLine(JSON.stringify(payload));
      } catch (err) {
        clearTimeout(timer);
        this.pending.delete(id);
        reject(
          err instanceof Error
            ? new McpSerializableError(err.message)
            : new McpSerializableError(String(err)),
        );
      }
    });
  }

  private writeStdioLine(line: string): void {
    if (!this.child?.stdin.writable) {
      throw new McpSerializableError(
        `MCP server "${this.serverName}" stdin unavailable`,
      );
    }
    this.child.stdin.write(`${line}\n`);
  }

  private dispatchResponse(message: JsonRpcResponse): void {
    const entry = this.pending.get(message.id);
    if (!entry) {
      return;
    }
    clearTimeout(entry.timer);
    this.pending.delete(message.id);
    if (message.error) {
      entry.reject(
        new McpSerializableError(
          message.error.message || `JSON-RPC error ${message.error.code}`,
        ),
      );
      return;
    }
    entry.resolve(message.result);
  }

  private failAllPending(err: McpSerializableError): void {
    for (const [id, entry] of this.pending) {
      clearTimeout(entry.timer);
      entry.reject(err);
      this.pending.delete(id);
    }
  }

  private async requestHttp(
    id: JsonRpcId,
    payload: Record<string, unknown>,
  ): Promise<unknown> {
    const response = await this.postHttp(payload, true);
    const parsed = this.parseJsonRpcBody(response.body, id);
    if (parsed.error) {
      throw new McpSerializableError(
        parsed.error.message || `JSON-RPC error ${parsed.error.code}`,
      );
    }
    return parsed.result;
  }

  private async postHttp(
    payload: Record<string, unknown>,
    expectResponse: boolean,
  ): Promise<{ body: string; sessionId: string | null }> {
    if (!this.httpUrl) {
      throw new McpSerializableError(
        `MCP server "${this.serverName}" HTTP url is not set`,
      );
    }

    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
      Accept: 'application/json, text/event-stream',
      ...this.httpHeaders,
    };
    if (this.sessionId) {
      headers['mcp-session-id'] = this.sessionId;
    }

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), this.timeoutMs());
    try {
      const res = await fetch(this.httpUrl, {
        method: 'POST',
        headers,
        body: JSON.stringify(payload),
        signal: controller.signal,
      });

      const sessionHeader =
        res.headers.get('mcp-session-id')
        ?? res.headers.get('MCP-Session-Id');
      if (sessionHeader) {
        this.sessionId = sessionHeader;
      }

      const body = await res.text();
      if (!res.ok) {
        throw new McpSerializableError(
          `MCP HTTP ${res.status} for "${this.serverName}": ${body.slice(0, 500)}`,
        );
      }
      if (!expectResponse) {
        return { body: '', sessionId: this.sessionId };
      }
      return { body, sessionId: this.sessionId };
    } catch (err) {
      if (err instanceof McpSerializableError) {
        throw err;
      }
      const message =
        err instanceof Error ? err.message : String(err);
      throw new McpSerializableError(
        `MCP HTTP request failed for "${this.serverName}": ${message}`,
      );
    } finally {
      clearTimeout(timer);
    }
  }

  private parseJsonRpcBody(
    body: string,
    expectedId: JsonRpcId,
  ): JsonRpcResponse {
    const trimmed = body.trim();
    if (!trimmed) {
      throw new McpSerializableError(
        `MCP server "${this.serverName}" returned empty HTTP body`,
      );
    }

    if (trimmed.startsWith('{')) {
      return this.parseSingleJsonRpc(trimmed, expectedId);
    }

    const fromSse = this.parseSseJsonRpc(trimmed, expectedId);
    if (fromSse) {
      return fromSse;
    }

    throw new McpSerializableError(
      `MCP server "${this.serverName}" returned unrecognized HTTP payload`,
    );
  }

  private parseSingleJsonRpc(raw: string, expectedId: JsonRpcId): JsonRpcResponse {
    let parsed: unknown;
    try {
      parsed = JSON.parse(raw);
    } catch {
      throw new McpSerializableError(
        `MCP server "${this.serverName}" returned invalid JSON`,
      );
    }
    if (!parsed || typeof parsed !== 'object') {
      throw new McpSerializableError(
        `MCP server "${this.serverName}" returned invalid JSON-RPC`,
      );
    }
    const msg = parsed as JsonRpcResponse;
    if (msg.id !== expectedId) {
      throw new McpSerializableError(
        `MCP server "${this.serverName}" JSON-RPC id mismatch`,
      );
    }
    return msg;
  }

  private parseSseJsonRpc(
    raw: string,
    expectedId: JsonRpcId,
  ): JsonRpcResponse | null {
    const dataLines: string[] = [];
    for (const line of raw.split('\n')) {
      const trimmed = line.trim();
      if (trimmed.startsWith('data:')) {
        dataLines.push(trimmed.slice(5).trim());
      }
    }
    if (dataLines.length === 0) {
      return null;
    }
    const combined = dataLines.join('\n');
    return this.parseSingleJsonRpc(combined, expectedId);
  }
}