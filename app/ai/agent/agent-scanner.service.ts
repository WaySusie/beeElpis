import { Injectable, OnModuleInit } from '@nestjs/common';
import { createRequire } from 'module';
import fs from 'fs';
import path from 'path';
import type { AgentDefinition } from './agent.interface';

const requireRuntime = createRequire(__filename);

function isAgentDefinition(value: unknown): value is AgentDefinition {
  if (!value || typeof value !== 'object') {
    return false;
  }
  const record = value as Record<string, unknown>;
  if (typeof record.name !== 'string' || record.name.length === 0) {
    return false;
  }
  if (!Array.isArray(record.skills)) {
    return false;
  }
  if (!record.skills.every((item) => typeof item === 'string')) {
    return false;
  }
  if (!Array.isArray(record.tools)) {
    return false;
  }
  if (!record.tools.every((item) => typeof item === 'string')) {
    return false;
  }
  if (
    record.prompt !== undefined
    && typeof record.prompt !== 'string'
  ) {
    return false;
  }
  if (
    record.promptFile !== undefined
    && typeof record.promptFile !== 'string'
  ) {
    return false;
  }
  if (record.model !== undefined && typeof record.model !== 'string') {
    return false;
  }
  return true;
}

function resolvePromptFile(
  agentFile: string,
  def: AgentDefinition,
): AgentDefinition {
  if (!def.promptFile) {
    return def;
  }
  const promptPath = path.resolve(path.dirname(agentFile), def.promptFile);
  try {
    const prompt = fs.readFileSync(promptPath, 'utf8');
    return { ...def, prompt };
  } catch (err) {
    console.error(
      `[agent-scanner] failed to read promptFile for "${def.name}" at ${promptPath}:`,
      err,
    );
    return def;
  }
}

@Injectable()
export class AgentScannerService implements OnModuleInit {
  private readonly registry = new Map<string, AgentDefinition>();

  onModuleInit() {
    this.scanDistAgents();
  }

  get(name: string): AgentDefinition | undefined {
    return this.registry.get(name);
  }

  list(): AgentDefinition[] {
    return [...this.registry.values()].sort((a, b) =>
      a.name.localeCompare(b.name),
    );
  }

  listNames(): string[] {
    return [...this.registry.keys()].sort();
  }

  private scanDistAgents() {
    const { sync: globSync } = requireRuntime('glob') as {
      sync: (
        pattern: string,
        opts?: { cwd?: string; absolute?: boolean },
      ) => string[];
    };
    const agentsRoot = path.resolve(process.cwd(), 'dist/agents');
    const files = globSync('**/*.agent.js', {
      cwd: agentsRoot,
      absolute: true,
    });
    files.sort();

    for (const file of files) {
      let candidate: unknown;
      try {
        const exp = requireRuntime(file) as { default?: unknown };
        candidate = exp.default !== undefined ? exp.default : exp;
      } catch (err) {
        console.error(`[agent-scanner] failed to load ${file}:`, err);
        continue;
      }

      if (!isAgentDefinition(candidate)) {
        console.error(
          `[agent-scanner] invalid AgentDefinition (need name, skills[], tools[]): ${file}`,
        );
        continue;
      }

      const resolved = resolvePromptFile(file, candidate);
      if (!resolved.prompt?.trim() && resolved.promptFile) {
        console.warn(
          `[agent-scanner] agent "${resolved.name}" has promptFile but no prompt loaded: ${file}`,
        );
      }

      if (this.registry.has(resolved.name)) {
        console.warn(
          `[agent-scanner] duplicate agent name "${resolved.name}", skipping ${file}`,
        );
        continue;
      }

      this.registry.set(resolved.name, resolved);
    }

    const names = this.listNames();
    console.log(
      `[agent-scanner] registered agents (${names.length}): ${names.join(', ') || '(none)'}`,
    );
  }
}