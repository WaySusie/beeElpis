import { Module } from '@nestjs/common';
import { AgentModule } from '../agent/agent.module';
import { GuardrailModule } from '../guardrail/guardrail.module';
import { MemoryModule } from '../memory/memory.module';
import { SkillModule } from '../skill/skill.module';
import { ToolModule } from '../tool/tool.module';
import { TraceModule } from '../trace/trace.module';
import { ExecutorService } from './executor.service';
import { OrchestratorService } from './orchestrator.service';
import { PlannerService } from './planner.service';

@Module({
  imports: [
    AgentModule,
    SkillModule,
    ToolModule,
    TraceModule,
    GuardrailModule,
    MemoryModule,
  ],
  providers: [PlannerService, ExecutorService, OrchestratorService],
  exports: [PlannerService, ExecutorService, OrchestratorService],
})
export class RuntimeModule {}