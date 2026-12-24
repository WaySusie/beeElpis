export interface SkillContext {
  [key: string]: unknown;
}

export interface SkillDefinition {
  name: string;
  description: string;
  inputSchema: unknown;
  execute(input: unknown, ctx: SkillContext): Promise<unknown>;
}