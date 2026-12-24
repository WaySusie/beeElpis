import { Module, type OnModuleDestroy, type OnModuleInit } from '@nestjs/common';
import { ToolModule } from '../tool/tool.module';
import { ToolRegistryService } from '../tool/tool-registry.service';
import { McpLoader } from './mcp.loader';
import { McpRegistryService } from './mcp-registry.service';
import type { McpClient } from './mcp.client';

@Module({
  imports: [ToolModule],
  providers: [McpLoader, McpRegistryService],
  exports: [McpLoader, McpRegistryService],
})
export class McpModule implements OnModuleInit, OnModuleDestroy {
  private clients: McpClient[] = [];

  constructor(
    private readonly loader: McpLoader,
    private readonly registry: McpRegistryService,
    private readonly toolRegistry: ToolRegistryService,
  ) {}

  async onModuleInit(): Promise<void> {
    const { bundles, clients } = await this.loader.load();
    this.clients = clients;
    this.registry.registerAll(this.toolRegistry, bundles);
  }

  async onModuleDestroy(): Promise<void> {
    await Promise.all(this.clients.map((client) => client.close()));
    this.clients = [];
  }
}