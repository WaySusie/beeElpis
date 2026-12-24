import { DynamicTool } from '@langchain/core/tools';
import type { StructuredToolInterface } from '@langchain/core/tools';
import type { AgentDefinition } from '../../agent/agent.interface';
import { SkillScannerService } from '../../skill/skill-scanner.service';
import type { SkillContext } from '../../skill/skill.interface';
import { ToolRegistryService } from '../../tool/tool-registry.service';

export function buildStructuredTools(
  agent: AgentDefinition,
  skillScanner: SkillScannerService,
  toolRegistry: ToolRegistryService,
): StructuredToolInterface[] {
  const tools: StructuredToolInterface[] = [];

  for (const name of agent.skills) {
    const skill = skillScanner.get(name);
    if (!skill) {
      continue;
    }
    const skillName = skill.name;
    tools.push(
      new DynamicTool({
        name: skillName,
        description: skill.description,
        func: async (rawInput: string) => {
          let input: unknown = rawInput;
          try {
            input = JSON.parse(rawInput);
          } catch {
            input = rawInput;
          }
          const ctx: SkillContext = {};
          const result = await skill.execute(input, ctx);
          return typeof result === 'string' ? result : JSON.stringify(result);
        },
      }),
    );
  }

  for (const name of agent.tools) {
    const tool = toolRegistry.get(name);
    if (!tool) {
      continue;
    }
    tools.push(
      new DynamicTool({
        name: tool.name,
        description: tool.description,
        func: async (rawInput: string) => {
          let input: unknown = rawInput;
          try {
            input = JSON.parse(rawInput);
          } catch {
            input = rawInput;
          }
          const result = await tool.execute(input);
          return typeof result === 'string' ? result : JSON.stringify(result);
        },
      }),
    );
  }

  return tools.sort((a, b) => a.name.localeCompare(b.name));
}