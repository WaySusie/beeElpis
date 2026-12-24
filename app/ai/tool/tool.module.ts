import { Module } from '@nestjs/common';
import { RagModule } from '../rag/rag.module';
import { SkillModule } from '../skill/skill.module';
import { ToolRegistryService } from './tool-registry.service';

@Module({
  imports: [RagModule, SkillModule],
  providers: [ToolRegistryService],
  exports: [ToolRegistryService],
})
export class ToolModule {}