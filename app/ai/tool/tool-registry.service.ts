import { Injectable, OnModuleInit } from '@nestjs/common';
import { ModuleRef } from '@nestjs/core';
import { builtinTools } from './builtin';
import type { ToolDefinition } from './tool.interface';

export type ToolListItem = Pick<
  ToolDefinition,
  'name' | 'description' | 'inputSchema' | 'source'
>;

@Injectable()
export class ToolRegistryService implements OnModuleInit {
  private readonly registry = new Map<string, ToolDefinition>();

  constructor(private readonly moduleRef: ModuleRef) {}

  onModuleInit() {
    for (const factory of builtinTools) {
      this.register(factory({ moduleRef: this.moduleRef }));
    }
    const names = this.listNames();
    console.log(
      `[tool-registry] registered tools (${names.length}): ${names.join(', ') || '(none)'}`,
    );
  }

  register(tool: ToolDefinition) {
    if (this.registry.has(tool.name)) {
      console.warn(
        `[tool-registry] duplicate tool name "${tool.name}", skipping`,
      );
      return;
    }
    this.registry.set(tool.name, tool);
  }

  get(name: string): ToolDefinition | undefined {
    return this.registry.get(name);
  }

  list(): ToolListItem[] {
    return [...this.registry.values()]
      .sort((a, b) => a.name.localeCompare(b.name))
      .map(({ name, description, inputSchema, source }) => ({
        name,
        description,
        inputSchema,
        source,
      }));
  }

  listNames(): string[] {
    return [...this.registry.keys()].sort();
  }
}