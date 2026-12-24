import { Injectable, OnModuleInit } from '@nestjs/common';
import { createRequire } from 'module';
import path from 'path';
import type { SkillDefinition } from './skill.interface';

const requireRuntime = createRequire(__filename);

export type OpenAiToolDeclaration = {
  type: 'function';
  function: {
    name: string;
    description: string;
    parameters: unknown;
  };
};

function isSkillDefinition(value: unknown): value is SkillDefinition {
  if (!value || typeof value !== 'object') {
    return false;
  }
  const record = value as Record<string, unknown>;
  return (
    typeof record.name === 'string'
    && record.name.length > 0
    && typeof record.description === 'string'
    && record.inputSchema !== undefined
    && typeof record.execute === 'function'
  );
}

@Injectable()
export class SkillScannerService implements OnModuleInit {
  private readonly registry = new Map<string, SkillDefinition>();

  onModuleInit() {
    this.scanDistSkills();
  }

  get(name: string): SkillDefinition | undefined {
    return this.registry.get(name);
  }

  listNames(): string[] {
    return [...this.registry.keys()].sort();
  }

  toToolsPayload(): OpenAiToolDeclaration[] {
    return [...this.registry.values()]
      .sort((a, b) => a.name.localeCompare(b.name))
      .map((skill) => ({
        type: 'function',
        function: {
          name: skill.name,
          description: skill.description,
          parameters: skill.inputSchema,
        },
      }));
  }

  private scanDistSkills() {
    const { sync: globSync } = requireRuntime('glob') as {
      sync: (
        pattern: string,
        opts?: { cwd?: string; absolute?: boolean },
      ) => string[];
    };
    const skillsRoot = path.resolve(process.cwd(), 'dist/skills');
    const files = globSync('**/*.skill.js', {
      cwd: skillsRoot,
      absolute: true,
    });
    files.sort();

    for (const file of files) {
      let candidate: unknown;
      try {
        const exp = requireRuntime(file) as { default?: unknown };
        candidate = exp.default !== undefined ? exp.default : exp;
      } catch (err) {
        console.error(`[skill-scanner] failed to load ${file}:`, err);
        continue;
      }

      if (!isSkillDefinition(candidate)) {
        console.error(
          `[skill-scanner] invalid SkillDefinition (need name, description, inputSchema, execute): ${file}`,
        );
        continue;
      }

      if (this.registry.has(candidate.name)) {
        console.warn(
          `[skill-scanner] duplicate skill name "${candidate.name}", skipping ${file}`,
        );
        continue;
      }

      this.registry.set(candidate.name, candidate);
    }

    const names = this.listNames();
    console.log(
      `[skill-scanner] registered skills (${names.length}): ${names.join(', ') || '(none)'}`,
    );

    const toolsPayload = this.toToolsPayload();
    console.log(
      '[skill-scanner] OpenAI tools payload (declare only, not sent):',
      JSON.stringify(toolsPayload, null, 2),
    );
  }
}