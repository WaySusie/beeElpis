import { Injectable } from '@nestjs/common';
import { ConfigService } from '../../config/config.service';
import { AgentScannerService } from '../agent/agent-scanner.service';
import type { AgentDefinition } from '../agent/agent.interface';
import type { LlmMessage, PlanResult, RunResult, RunStreamEvent, Step } from '../contracts';
import { GuardrailService } from '../guardrail/guardrail.service';
import { CheckpointService } from '../memory/checkpoint.service';
import { ThreadService } from '../memory/thread.service';
import type { ThreadCheckpoint } from '../store/store.interface';
import { SkillScannerService } from '../skill/skill-scanner.service';
import { ToolRegistryService } from '../tool/tool-registry.service';
import { TraceService } from '../trace/trace.service';
import type { ExecutorOutcome } from './executor.service';
import { ExecutorService } from './executor.service';
import type { OpenAiToolSchema } from './planner.service';
import { PlannerService } from './planner.service';
import { resolveMaxIterations } from './runtime.types';

@Injectable()
export class OrchestratorService {
  constructor(
    private readonly configService: ConfigService,
    private readonly agentScanner: AgentScannerService,
    private readonly skillScanner: SkillScannerService,
    private readonly toolRegistry: ToolRegistryService,
    private readonly planner: PlannerService,
    private readonly executor: ExecutorService,
    private readonly trace: TraceService,
    private readonly guardrail: GuardrailService,
    private readonly thread: ThreadService,
    private readonly checkpoint: CheckpointService,
  ) {}

  async run(
    agentName: string,
    input: unknown,
    threadId?: string,
  ): Promise<RunResult> {
    const events: RunStreamEvent[] = [];
    for await (const event of this.runStream(agentName, input, threadId)) {
      events.push(event);
    }
    const done = events.find((item) => item.type === 'done');
    if (done && done.type === 'done') {
      return {
        runId: done.runId,
        output: done.output,
        steps: done.steps,
        threadId: done.threadId,
      };
    }
    throw new Error('orchestrator finished without done event');
  }

  async *runStream(
    agentName: string,
    input: unknown,
    threadId?: string,
  ): AsyncGenerator<RunStreamEvent> {
    const agent = this.agentScanner.get(agentName);
    if (!agent) {
      throw new Error(`agent not found: ${agentName}`);
    }

    const resolvedThreadId = this.thread.ensureThread(threadId);
    const userText = this.formatUserInput(input);
    const guardrailCheck = this.guardrail.check(userText);
    if (!guardrailCheck.safe) {
      yield* this.emitGuardrailBlock({
        agentName,
        input,
        userText,
        threadId: resolvedThreadId,
        reason: guardrailCheck.reason,
      });
      return;
    }

    const priorCheckpoint = await this.checkpoint.load(resolvedThreadId);
    const historyMessages = this.buildHistoryMessages(priorCheckpoint);
    const maxIterations = resolveMaxIterations(this.configService);
    const openAiTools = this.buildOpenAiTools(agent);

    const runId = this.trace.createRun({ agentName, input });
    const steps: Step[] = [];
    const messages = this.buildInitialMessages(
      agent,
      userText,
      historyMessages,
    );

    let output = '';
    for (let iteration = 0; iteration < maxIterations; iteration += 1) {
      const planOutcome = await this.planner.plan(messages, openAiTools, {
        model: agent.model,
      });
      const plan = planOutcome.plan;

      const planStep = this.recordStep(steps, {
        type: 'plan',
        iteration,
        action: plan.action,
        name: plan.name,
        input: plan.input,
        message: plan.response,
      });
      yield { type: 'step', step: planStep };
      await this.trace.addStep(runId, planStep);

      messages.push(plan.response);

      if (plan.action === 'final' || planOutcome.kind === 'final') {
        output =
          planOutcome.kind === 'final'
            ? planOutcome.finalAnswer
            : this.readAssistantText(plan.response);
        const finalStep = this.recordStep(steps, {
          type: 'final',
          iteration,
          output,
          message: plan.response,
        });
        yield { type: 'step', step: finalStep };
        await this.trace.addStep(runId, finalStep);
        for (const delta of this.chunkText(output)) {
          yield { type: 'delta', delta };
        }
        await this.trace.setOutput(runId, output);
        await this.persistThreadCheckpoint(
          resolvedThreadId,
          priorCheckpoint,
          userText,
          output,
        );
        yield {
          type: 'done',
          runId,
          output,
          steps,
          threadId: resolvedThreadId,
        };
        return;
      }

      const outcome = await this.executor.execute(plan);
      const execType = plan.action === 'skill' ? 'skill' : 'tool';
      const execStep = this.recordStep(steps, {
        type: execType,
        iteration,
        name: plan.name,
        source:
          execType === 'tool' && plan.name
            ? (outcome.ok && outcome.kind === 'tool'
                ? outcome.source
                : this.toolRegistry.get(plan.name)?.source)
            : undefined,
        input: plan.input,
        output: outcome.ok
          ? (outcome.stepOutput ?? outcome.result)
          : outcome.error,
        error: outcome.ok ? undefined : outcome.error,
      });
      yield { type: 'step', step: execStep };
      await this.trace.addStep(runId, execStep);

      const toolMessage = this.buildToolMessage(plan, outcome);
      messages.push(toolMessage);

      const observeStep = this.recordStep(steps, {
        type: 'observe',
        iteration,
        name: plan.name,
        output: outcome.ok ? outcome.result : outcome.error,
        message: toolMessage,
      });
      yield { type: 'step', step: observeStep };
      await this.trace.addStep(runId, observeStep);
    }

    output =
      output
      || 'Agent stopped: maximum iterations reached without a final answer.';
    const finalStep = this.recordStep(steps, {
      type: 'final',
      iteration: maxIterations - 1,
      output,
    });
    yield { type: 'step', step: finalStep };
    await this.trace.addStep(runId, finalStep);
    for (const delta of this.chunkText(output)) {
      yield { type: 'delta', delta };
    }
    await this.trace.setOutput(runId, output);
    await this.persistThreadCheckpoint(
      resolvedThreadId,
      priorCheckpoint,
      userText,
      output,
    );
    yield {
      type: 'done',
      runId,
      output,
      steps,
      threadId: resolvedThreadId,
    };
  }

  private buildOpenAiTools(agent: AgentDefinition): OpenAiToolSchema[] {
    const tools: OpenAiToolSchema[] = [];
    for (const name of agent.skills) {
      const skill = this.skillScanner.get(name);
      if (!skill) {
        continue;
      }
      tools.push({
        type: 'function',
        function: {
          name: skill.name,
          description: skill.description,
          parameters: {
            type: 'object',
            properties: {},
            additionalProperties: true,
          },
        },
      });
    }
    for (const name of agent.tools) {
      const tool = this.toolRegistry.get(name);
      if (!tool) {
        continue;
      }
      tools.push({
        type: 'function',
        function: {
          name: tool.name,
          description: tool.description,
          parameters:
            tool.inputSchema && typeof tool.inputSchema === 'object'
              ? (tool.inputSchema as Record<string, unknown>)
              : { type: 'object', properties: {}, additionalProperties: true },
        },
      });
    }
    return tools.sort((a, b) =>
      a.function.name.localeCompare(b.function.name),
    );
  }

  private async *emitGuardrailBlock(meta: {
    agentName: string;
    input: unknown;
    userText: string;
    threadId: string;
    reason?: string;
  }): AsyncGenerator<RunStreamEvent> {
    const runId = this.trace.createRun({
      agentName: meta.agentName,
      input: meta.input,
    });
    const steps: Step[] = [];
    const output = meta.reason
      ? `请求已被安全策略拒绝：${meta.reason}`
      : '请求已被安全策略拒绝。';
    const step = this.recordStep(steps, {
      type: 'guardrail',
      iteration: 0,
      input: meta.userText,
      output: { reason: meta.reason },
    });
    yield { type: 'step', step };
    await this.trace.addStep(runId, step);
    for (const delta of this.chunkText(output)) {
      yield { type: 'delta', delta };
    }
    await this.trace.setOutput(runId, output);
    yield {
      type: 'done',
      runId,
      output,
      steps,
      threadId: meta.threadId,
    };
  }

  private buildHistoryMessages(
    checkpoint: ThreadCheckpoint | null,
  ): LlmMessage[] {
    const base: ThreadCheckpoint = checkpoint ?? {
      threadId: '',
      messages: [],
      updatedAt: Date.now(),
    };
    const truncated = this.thread.truncate(base.messages);
    return this.thread.buildContextMessages({
      ...base,
      messages: truncated,
    });
  }

  private async persistThreadCheckpoint(
    threadId: string,
    prior: ThreadCheckpoint | null,
    userText: string,
    output: string,
  ): Promise<void> {
    const base: ThreadCheckpoint = prior ?? {
      threadId,
      messages: [],
      updatedAt: Date.now(),
    };
    const withTurn = this.thread.appendTurn(base, userText, output);
    const persisted: ThreadCheckpoint = {
      ...withTurn,
      messages: this.thread.truncate(withTurn.messages),
      updatedAt: Date.now(),
    };
    await this.checkpoint.save(persisted);
  }

  private formatUserInput(input: unknown): string {
    return typeof input === 'string' ? input : JSON.stringify(input ?? null);
  }

  private buildInitialMessages(
    agent: AgentDefinition,
    userText: string,
    history: LlmMessage[],
  ): LlmMessage[] {
    const messages: LlmMessage[] = [];
    const systemPrompt = agent.prompt?.trim();
    if (systemPrompt) {
      messages.push({ role: 'system', content: systemPrompt });
    }
    messages.push(...history);
    messages.push({ role: 'user', content: userText });
    return messages;
  }

  private buildToolMessage(
    plan: PlanResult,
    outcome: ExecutorOutcome,
  ): LlmMessage {
    const payload = outcome.ok ? outcome.result : outcome.error;
    return {
      role: 'tool',
      tool_call_id: plan.toolCallId ?? `call_${plan.name ?? 'unknown'}`,
      content: JSON.stringify(payload ?? null),
    };
  }

  private readAssistantText(message: LlmMessage): string {
    return typeof message.content === 'string' ? message.content : '';
  }

  private recordStep(
    steps: Step[],
    partial: Omit<Step, 'timestamp'>,
  ): Step {
    const step: Step = {
      ...partial,
      timestamp: new Date().toISOString(),
    };
    steps.push(step);
    return step;
  }

  private *chunkText(text: string): Generator<string> {
    if (!text) {
      return;
    }
    const size = 24;
    for (let i = 0; i < text.length; i += size) {
      yield text.slice(i, i + size);
    }
  }
}