import { Module } from '@nestjs/common';
import { AgentModule } from './agent/agent.module';
import { AiController } from './ai.controller';
import { GuardrailModule } from './guardrail/guardrail.module';
import { LcLgRuntimeModule } from './lc-lg-runtime/lc-lg-runtime.module';
import { RuntimeModule } from './runtime/runtime.module';
import { TraceModule } from './trace/trace.module';
import { McpModule } from './mcp/mcp.module';
import { MemoryModule } from './memory/memory.module';
import { RagModule } from './rag/rag.module';
import { SkillModule } from './skill/skill.module';
import { StoreModule } from './store/store.module';
import { ToolModule } from './tool/tool.module';

@Module({
  imports: [
    StoreModule,
    SkillModule,
    ToolModule,
    McpModule,
    AgentModule,
    LcLgRuntimeModule,
    RuntimeModule,
    RagModule,
    MemoryModule,
    TraceModule,
    GuardrailModule,
  ],
  controllers: [AiController],
  exports: [
    StoreModule,
    SkillModule,
    ToolModule,
    McpModule,
    AgentModule,
    LcLgRuntimeModule,
    RuntimeModule,
    RagModule,
    MemoryModule,
    GuardrailModule,
    TraceModule,
  ],
})
export class AiModule {}