import { Injectable } from '@nestjs/common';
import { AIMessage, HumanMessage, SystemMessage, ToolMessage } from '@langchain/core/messages';
import type { StructuredToolInterface } from '@langchain/core/tools';
import { randomUUID } from 'crypto';
import { ConfigService } from '../../../config/config.service';
import type { LlmMessage, PlanAction, PlanResult } from '../../contracts';
import { SkillScannerService } from '../../skill/skill-scanner.service';
import { ToolRegistryService } from '../../tool/tool-registry.service';
import { resolveLlm } from '../internal/load-llm-config';

export type LangChainPlanOutcome =
  | { kind: 'final'; plan: PlanResult; finalAnswer: string }
  | { kind: 'tool'; plan: PlanResult; toolCalls: NonNullable<LlmMessage['tool_calls']> };

@Injectable()
export class LangChainPlannerService {
  constructor(
    private readonly configService: ConfigService,
    private readonly skillScanner: SkillScannerService,
    private readonly toolRegistry: ToolRegistryService,
  ) {}

  async plan(
    messages: LlmMessage[],
    boundTools: StructuredToolInterface[],
    options?: { model?: string },
  ): Promise<LangChainPlanOutcome> {
    const resolved = resolveLlm(this.configService, options?.model);
    const openAiTools = boundTools.map((tool) => ({
      type: 'function' as const,
      function: {
        name: tool.name,
        description: tool.description,
        parameters: { type: 'object', properties: {}, additionalProperties: true },
      },
    }));

    if (resolved.kind === 'langchain') {
      const chat = resolved.model;
      const lcMessages = this.toLangChainMessages(messages);
      if (boundTools.length > 0) {
        const model = chat.bindTools(boundTools);
        const response = await model.invoke(lcMessages);
        return this.fromLangChainAssistant(response);
      }
      const response = await chat.invoke(lcMessages);
      return this.fromLangChainAssistant(response);
    }

    const assistant = await this.completeViaCustomProvider(
      resolved.provider,
      messages,
      openAiTools,
      options?.model,
    );
    const plan = this.parseGatewayAssistant(assistant);
    if (plan.action === 'final') {
      return {
        kind: 'final',
        plan,
        finalAnswer: plan.output ?? this.readContent(assistant),
      };
    }
    return {
      kind: 'tool',
      plan,
      toolCalls: plan.response.tool_calls ?? [],
    };
  }

  private async completeViaCustomProvider(
    provider: import('../../contracts').LlmProvider,
    messages: LlmMessage[],
    openAiTools: Array<{
      type: 'function';
      function: {
        name: string;
        description: string;
        parameters: Record<string, unknown>;
      };
    }>,
    modelKey?: string,
  ): Promise<LlmMessage> {
    const toolOptions = openAiTools.length
      ? { model: modelKey, tools: openAiTools }
      : { model: modelKey };
    if (provider.completeAssistant) {
      return provider.completeAssistant(messages, toolOptions);
    }
    const raw = await provider.chat(messages, toolOptions);
    if (typeof raw !== 'string') {
      throw new Error('custom LlmProvider must not stream in agent planner');
    }
    return { role: 'assistant', content: raw };
  }

  private toLangChainMessages(messages: LlmMessage[]) {
    return messages.map((message) => {
      const content =
        typeof message.content === 'string' ? message.content : '';
      if (message.role === 'system') {
        return new SystemMessage(content);
      }
      if (message.role === 'assistant') {
        return new AIMessage({
          content,
          tool_calls: message.tool_calls?.map((call) => ({
            id: call.id,
            name: call.function.name,
            args: JSON.parse(call.function.arguments || '{}'),
            type: 'tool_call' as const,
          })),
        });
      }
      if (message.role === 'tool') {
        return new ToolMessage({
          content,
          tool_call_id: message.tool_call_id ?? '',
        });
      }
      return new HumanMessage(content);
    });
  }

  private fromLangChainAssistant(message: AIMessage): LangChainPlanOutcome {
    const toolCalls = message.tool_calls ?? [];
    if (toolCalls.length > 0) {
      const call = toolCalls[0];
      const name = call.name?.trim();
      if (!name) {
        const text = this.readLangChainContent(message);
        return {
          kind: 'final',
          plan: {
            action: 'final',
            response: { role: 'assistant', content: text },
            output: text,
          },
          finalAnswer: text,
        };
      }
      const action = this.inferAction(name);
      const toolCallId = call.id ?? `call_${randomUUID()}`;
      const args = call.args ?? {};
      const plan: PlanResult = {
        action,
        response: {
          role: 'assistant',
          content: this.readLangChainContent(message),
          tool_calls: [
            {
              id: toolCallId,
              type: 'function',
              function: {
                name,
                arguments: JSON.stringify(args),
              },
            },
          ],
        },
        toolCallId,
        name,
        input: args,
      };
      return {
        kind: 'tool',
        plan,
        toolCalls: plan.response.tool_calls ?? [],
      };
    }

    const text = this.readLangChainContent(message);
    return {
      kind: 'final',
      plan: {
        action: 'final',
        response: { role: 'assistant', content: text },
        output: text,
      },
      finalAnswer: text,
    };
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

  private readLangChainContent(message: AIMessage): string {
    if (typeof message.content === 'string') {
      return message.content;
    }
    if (Array.isArray(message.content)) {
      return message.content
        .map((part) => {
          if (typeof part === 'string') {
            return part;
          }
          if (part && typeof part === 'object' && 'text' in part) {
            return String((part as { text?: string }).text ?? '');
          }
          return '';
        })
        .join('');
    }
    return '';
  }
}