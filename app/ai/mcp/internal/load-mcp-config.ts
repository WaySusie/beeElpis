import { ConfigService } from '../../../config/config.service';
import type { McpConfig, McpServerConfig } from '../mcp.types';

function hasCommand(server: McpServerConfig): boolean {
  return typeof server.command === 'string' && server.command.trim() !== '';
}

function hasUrl(server: McpServerConfig): boolean {
  return typeof server.url === 'string' && server.url.trim() !== '';
}

function normalizeServer(entry: unknown, index: number): McpServerConfig | null {
  if (!entry || typeof entry !== 'object') {
    return null;
  }
  const raw = entry as Record<string, unknown>;
  const name = typeof raw.name === 'string' ? raw.name.trim() : '';
  if (!name) {
    return null;
  }

  const command = typeof raw.command === 'string' ? raw.command : undefined;
  const url = typeof raw.url === 'string' ? raw.url : undefined;
  const commandOk = typeof command === 'string' && command.trim() !== '';
  const urlOk = typeof url === 'string' && url.trim() !== '';

  if (commandOk && urlOk) {
    throw new Error(
      `ai.mcp.servers[${index}] "${name}" has both command and url; use one transport only`,
    );
  }
  if (!commandOk && !urlOk) {
    return null;
  }

  const server: McpServerConfig = { name };
  if (commandOk) {
    server.command = command!.trim();
  }
  if (urlOk) {
    server.url = url!.trim();
  }
  if (typeof raw.timeoutMs === 'number' && Number.isFinite(raw.timeoutMs)) {
    server.timeoutMs = raw.timeoutMs;
  }
  if (Array.isArray(raw.args)) {
    server.args = raw.args.filter((item): item is string => typeof item === 'string');
  }
  if (raw.env && typeof raw.env === 'object' && raw.env !== null) {
    const env: Record<string, string> = {};
    for (const [key, value] of Object.entries(raw.env)) {
      if (typeof value === 'string') {
        env[key] = value;
      }
    }
    if (Object.keys(env).length > 0) {
      server.env = env;
    }
  }
  if (typeof raw.cwd === 'string' && raw.cwd.trim() !== '') {
    server.cwd = raw.cwd.trim();
  }
  if (raw.headers && typeof raw.headers === 'object' && raw.headers !== null) {
    const headers: Record<string, string> = {};
    for (const [key, value] of Object.entries(raw.headers)) {
      if (typeof value === 'string') {
        headers[key] = value;
      }
    }
    if (Object.keys(headers).length > 0) {
      server.headers = headers;
    }
  }

  return server;
}

export function loadMcpConfig(configService: ConfigService): McpConfig {
  const ai = configService.get('ai');
  const mcp = ai?.mcp;
  if (!mcp || typeof mcp !== 'object') {
    return { enabled: false, servers: [] };
  }

  const enabled = mcp.enabled === true;
  const rawServers = Array.isArray(mcp.servers) ? mcp.servers : [];
  const servers: McpServerConfig[] = [];
  for (let i = 0; i < rawServers.length; i += 1) {
    const normalized = normalizeServer(rawServers[i], i);
    if (normalized) {
      servers.push(normalized);
    }
  }

  return { enabled, servers };
}