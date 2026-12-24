import { Injectable } from '@nestjs/common';
import { ConfigService } from '../../config/config.service';
import type { PlanResult } from '../contracts';
import { resolveRagOptions } from '../rag/internal/load-rag-config';
import type { VectorHit } from '../rag/rag.interface';
import { SkillScannerService } from '../skill/skill-scanner.service';
import type { SkillContext } from '../skill/skill.interface';
import { ToolRegistryService } from '../tool/tool-registry.service';

export type ExecutorError = {
  ok: false;
  error: {
    type: 'not_found' | 'execution_failed';
    name: string;
    message: string;
  };
};

export type ExecutorSuccess = {
  ok: true;
  kind: 'skill' | 'tool';
  name: string;
  result: unknown;
  stepOutput?: unknown;
  source?: 'builtin' | 'mcp';
};

export type ExecutorOutcome = ExecutorSuccess | ExecutorError;

@Injectable()
export class ExecutorService {
  constructor(
    private readonly skillScanner: SkillScannerService,
    private readonly toolRegistry: ToolRegistryService,
    private readonly configService: ConfigService,
  ) {}

  async execute(plan: PlanResult): Promise<ExecutorOutcome> {
    const name = plan.name?.trim();
    if (!name) {
      return {
        ok: false,
        error: {
          type: 'not_found',
          name: '',
          message: 'plan is missing tool/skill name',
        },
      };
    }

    if (plan.action === 'skill' || this.skillScanner.get(name)) {
      return this.invokeSkill(name, plan.input);
    }

    if (plan.action === 'tool' || this.toolRegistry.get(name)) {
      return this.invokeTool(name, plan.input);
    }

    return {
      ok: false,
      error: {
        type: 'not_found',
        name,
        message: `unknown skill or tool: ${name}`,
      },
    };
  }

  private async invokeSkill(
    name: string,
    input: unknown,
  ): Promise<ExecutorOutcome> {
    const skill = this.skillScanner.get(name);
    if (!skill) {
      return {
        ok: false,
        error: {
          type: 'not_found',
          name,
          message: `skill not found: ${name}`,
        },
      };
    }
    try {
      const ctx: SkillContext = {};
      const result = await skill.execute(input, ctx);
      return { ok: true, kind: 'skill', name, result };
    } catch (err) {
      return {
        ok: false,
        error: {
          type: 'execution_failed',
          name,
          message: err instanceof Error ? err.message : String(err),
        },
      };
    }
  }

  private async invokeTool(
    name: string,
    input: unknown,
  ): Promise<ExecutorOutcome> {
    const tool = this.toolRegistry.get(name);
    if (!tool) {
      return {
        ok: false,
        error: {
          type: 'not_found',
          name,
          message: `tool not found: ${name}`,
        },
      };
    }
    try {
      const result = await tool.execute(input);
      const stepOutput = this.buildRetrieveStepOutput(name, result);
      return {
        ok: true,
        kind: 'tool',
        name,
        result,
        stepOutput,
        source: tool.source,
      };
    } catch (err) {
      return {
        ok: false,
        error: {
          type: 'execution_failed',
          name,
          message: err instanceof Error ? err.message : String(err),
        },
      };
    }
  }

  private buildRetrieveStepOutput(
    toolName: string,
    result: unknown,
  ): unknown | undefined {
    const retrieveName = resolveRagOptions(this.configService).tool.name;
    if (toolName !== retrieveName) {
      return undefined;
    }
    if (!result || typeof result !== 'object') {
      return undefined;
    }
    const hits = (result as { hits?: unknown }).hits;
    if (!Array.isArray(hits)) {
      return undefined;
    }
    return {
      hits: hits.map((hit) => {
        if (!hit || typeof hit !== 'object') {
          return hit;
        }
        const row = hit as VectorHit;
        const text =
          typeof row.text === 'string' ? row.text : String(row.text ?? '');
        const preview =
          text.length > 400 ? `${text.slice(0, 400)}…` : text;
        return {
          id: row.id,
          docId: row.docId,
          score: row.score,
          text: preview,
        };
      }),
    };
  }
}