import { Injectable } from '@nestjs/common';
import { randomUUID } from 'crypto';
import { ConfigService } from '../../config/config.service';
import type { LlmMessage, LlmProvider, PlanAction, PlanResult } from '../contracts';
import { SkillScannerService } from '../skill/skill-scanner.service';
import { ToolRegistryService } from '../tool/tool-registry.service';

export type OpenAiToolSchema = {
  type: 'function';
  function: {
    name: string;
    description: string;
    parameters: Record<string, unknown>;
  };
};

export type NativePlanOutcome =
  | { kind: 'final'; plan: PlanResult; finalAnswer: string }
  | { kind: 'tool'; plan: PlanResult };

const PLACEHOLDER_API_KEYS = new Set(['xxxx', '']);

@Injectable()
export class PlannerService {
  constructor(
    private readonly configService: ConfigService,
    private readonly skillScanner: SkillScannerService,
    private readonly toolRegistry: ToolRegistryService,
  ) {}

  async plan(
    messages: LlmMessage[],
    tools: OpenAiToolSchema[],
    options?: { model?: string },
  ): Promise<NativePlanOutcome> {
    const assistant = await this.completeAssistant(messages, tools, options?.model);
    let plan = this.parseGatewayAssistant(assistant);
    if (
      plan.action === 'final'
      && tools.length > 0
      && !assistant.tool_calls?.length
    ) {
      const fallback = this.parsePromptJsonPlan(assistant);
      if (fallback) {
        plan = fallback;
      }
    }
    if (plan.action === 'final') {
      return {
        kind: 'final',
        plan,
        finalAnswer: plan.output ?? this.readContent(assistant),
      };
    }
    return { kind: 'tool', plan };
  }

  private async completeAssistant(
    messages: LlmMessage[],
    tools: OpenAiToolSchema[],
    modelKey?: string,
  ): Promise<LlmMessage> {
    const ai = this.configService.get('ai');
    const llm = ai?.llm;
    if (!llm || typeof llm !== 'object') {
      throw new Error('ai.llm is not configured');
    }
    const key =
      modelKey && llm.models?.[modelKey] ? modelKey : llm.default;
    const entry = llm.models?.[key];
    if (!entry || typeof entry !== 'object') {
      throw new Error(`ai.llm.models.${key} is not configured`);
    }

    const use = (entry as { use?: unknown }).use;
    if (use) {
      const provider = this.resolveCustomProvider(key, use);
      const toolOptions = tools.length
        ? { model: key, tools }
        : { model: key };
      if (provider.completeAssistant) {
        return provider.completeAssistant(messages, toolOptions);
      }
      const raw = await provider.chat(messages, toolOptions);
      if (typeof raw !== 'string') {
        throw new Error('custom LlmProvider must not stream in agent planner');
      }
      return this.coerceAssistantFromString({
        role: 'assistant',
        content: raw,
      });
    }

    const provider = (entry as { provider?: string }).provider;
    if (provider !== 'openai-compatible') {
      throw new Error(
        `Unsupported ai.llm.models.${key} provider for native planner`,
      );
    }
    const baseURL = String((entry as { baseURL?: string }).baseURL ?? '').replace(
      /\/+$/,
      '',
    );
    const model = String((entry as { model?: string }).model ?? '');
    const apiKey = (entry as { apiKey?: string }).apiKey ?? '';
    if (!baseURL || !model || PLACEHOLDER_API_KEYS.has(apiKey.trim())) {
      throw new Error(`ai.llm.models.${key} is incomplete for chat completions`);
    }

    const body: Record<string, unknown> = {
      model,
      messages: messages.map((m) => ({
        role: m.role,
        content: m.content ?? '',
        ...(m.tool_calls ? { tool_calls: m.tool_calls } : {}),
        ...(m.tool_call_id ? { tool_call_id: m.tool_call_id } : {}),
      })),
      temperature: 0,
    };
    if (tools.length) {
      body.tools = tools;
    }

    const res = await fetch(`${baseURL}/chat/completions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify(body),
    });
    const json = (await res.json()) as {
      choices?: Array<{
        message?: LlmMessage;
      }>;
      error?: { message?: string };
    };
    if (!res.ok) {
      throw new Error(
        json.error?.message || `LLM HTTP ${res.status}`,
      );
    }
    const message = json.choices?.[0]?.message;
    if (!message) {
      throw new Error('LLM returned empty assistant message');
    }
    return message;
  }

  private resolveCustomProvider(
    modelKey: string,
    use: unknown,
  ): LlmProvider {
    if (typeof use === 'object' && use !== null && 'chat' in use) {
      return use as LlmProvider;
    }
    if (typeof use === 'function') {
      return new (use as new () => LlmProvider)();
    }
    throw new Error(`ai.llm.models.${modelKey}.use is not a valid LlmProvider`);
  }

  private coerceAssistantFromString(message: LlmMessage): LlmMessage {
    const content = this.readContent(message);
    try {
      const parsed = JSON.parse(content) as {
        tool_calls?: LlmMessage['tool_calls'];
        content?: string;
      };
      if (parsed?.tool_calls?.length) {
        return {
          role: 'assistant',
          content: parsed.content ?? content,
          tool_calls: parsed.tool_calls,
        };
      }
    } catch {
      /* prompt-JSON handled in parsePromptJsonPlan */
    }
    return message;
  }

  private parsePromptJsonPlan(message: LlmMessage): PlanResult | null {
    const content = this.readContent(message).trim();
    if (!content.startsWith('{')) {
      return null;
    }
    try {
      const parsed = JSON.parse(content) as {
        action?: string;
        name?: string;
        input?: unknown;
        output?: string;
      };
      if (parsed.action === 'final') {
        return {
          action: 'final',
          response: message,
          output: parsed.output ?? content,
        };
      }
      if (
        (parsed.action === 'skill' || parsed.action === 'tool')
        && typeof parsed.name === 'string'
        && parsed.name.trim()
      ) {
        const name = parsed.name.trim();
        const toolCallId = `call_${randomUUID()}`;
        return {
          action: parsed.action as PlanAction,
          response: {
            role: 'assistant',
            content: '',
            tool_calls: [
              {
                id: toolCallId,
                type: 'function',
                function: {
                  name,
                  arguments: JSON.stringify(parsed.input ?? {}),
                },
              },
            ],
          },
          toolCallId,
          name,
          input: parsed.input ?? {},
        };
      }
    } catch {
      return null;
    }
    return null;
  }

  private parseGatewayAssistant(message: LlmMessage): PlanResult {
    if (message.tool_calls?.length) {
      const call = message.tool_calls[0];
      const name = call.function?.name?.trim();
      if (!name) {
        return {
          action: 'final',
          response: message,
          output: this.readContent(message),
        };
      }
      let input: unknown = {};
      try {
        input = JSON.parse(call.function?.arguments ?? '{}');
      } catch {
        input = {};
      }
      return {
        action: this.inferAction(name),
        response: message,
        toolCallId: call.id,
        name,
        input,
      };
    }
    const content = this.readContent(message);
    return {
      action: 'final',
      response: message,
      output: content,
    };
  }

  private inferAction(name: string): PlanAction {
    if (this.skillScanner.get(name)) {
      return 'skill';
    }
    if (this.toolRegistry.get(name)) {
      return 'tool';
    }
    return 'tool';
  }

  private readContent(message: LlmMessage): string {
    return typeof message.content === 'string' ? message.content : '';
  }
}