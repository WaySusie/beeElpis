export interface SkillExecutionContext {
  [key: string]: unknown;
}

export type SkillContext = SkillExecutionContext;

export interface SkillDefinition {
  name: string;
  description: string;
  inputSchema: unknown;
  execute(input: unknown, ctx: SkillExecutionContext): Promise<unknown>;
}