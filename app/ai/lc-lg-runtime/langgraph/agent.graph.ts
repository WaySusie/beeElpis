import { END, START, StateGraph } from '@langchain/langgraph';
import type { ConfigService } from '../../../config/config.service';
import type { AgentDefinition } from '../../agent/agent.interface';
import type { LlmMessage, PlanResult } from '../../contracts';
import type { ExecutorOutcome, ExecutorService } from '../../runtime/executor.service';
import { resolveMaxIterations } from '../internal/load-runtime-config';
import type { LangChainPlannerService } from '../langchain/langchain-planner.service';
import { buildStructuredTools } from '../langchain/skill-tool.adapter';
import type { SkillScannerService } from '../../skill/skill-scanner.service';
import type { ToolRegistryService } from '../../tool/tool-registry.service';
import { AgentGraphState, type AgentGraphStateType } from './agent.state';

export type AgentGraphDeps = {
  configService: ConfigService;
  planner: LangChainPlannerService;
  executor: ExecutorService;
  skillScanner: SkillScannerService;
  toolRegistry: ToolRegistryService;
  agent: AgentDefinition;
  modelKey?: string;
};

export type AgentGraphDescription = {
  nodes: string[];
  edges: Array<{ from: string; to: string; label?: string }>;
};

export const AGENT_GRAPH_DESCRIPTION: AgentGraphDescription = {
  nodes: ['plan', 'execute', 'observe'],
  edges: [
    { from: '__start__', to: 'plan' },
    { from: 'plan', to: 'execute', label: 'tool' },
    { from: 'plan', to: '__end__', label: 'final' },
    { from: 'execute', to: 'observe' },
    { from: 'observe', to: 'plan', label: 'continue' },
    { from: 'observe', to: '__end__', label: 'max_iterations' },
  ],
};

export function describeAgentGraph(): AgentGraphDescription {
  return AGENT_GRAPH_DESCRIPTION;
}

export function buildAgentGraph(deps: AgentGraphDeps) {
  const maxIterations = resolveMaxIterations(deps.configService);
  const tools = buildStructuredTools(
    deps.agent,
    deps.skillScanner,
    deps.toolRegistry,
  );

  const planNode = async (
    state: AgentGraphStateType,
  ): Promise<Partial<AgentGraphStateType>> => {
    if (state.iteration >= maxIterations) {
      return {
        finished: true,
        output:
          state.output
          || 'Agent stopped: maximum iterations reached without a final answer.',
      };
    }
    const outcome = await deps.planner.plan(state.messages, tools, {
      model: deps.modelKey,
    });
    const plan = outcome.plan;
    const updates: Partial<AgentGraphStateType> = {
      plan,
      messages: [plan.response],
    };
    if (outcome.kind === 'final') {
      updates.finished = true;
      updates.output = outcome.finalAnswer;
    }
    return updates;
  };

  const executeNode = async (
    state: AgentGraphStateType,
  ): Promise<Partial<AgentGraphStateType>> => {
    const plan = state.plan;
    if (!plan || plan.action === 'final') {
      return { finished: true, output: state.output };
    }
    const outcome = await deps.executor.execute(plan);
    return { outcome };
  };

  const observeNode = async (
    state: AgentGraphStateType,
  ): Promise<Partial<AgentGraphStateType>> => {
    const plan = state.plan;
    const outcome = state.outcome;
    if (!plan || !outcome) {
      return { finished: true };
    }
    const toolMessage = buildToolMessage(plan, outcome);
    return {
      messages: [toolMessage],
      iteration: state.iteration + 1,
      plan: null,
      outcome: null,
    };
  };

  const graph = new StateGraph(AgentGraphState)
    .addNode('plan', planNode)
    .addNode('execute', executeNode)
    .addNode('observe', observeNode)
    .addEdge(START, 'plan')
    .addConditionalEdges('plan', (state) => {
      if (state.finished || state.plan?.action === 'final') {
        return END;
      }
      return 'execute';
    })
    .addEdge('execute', 'observe')
    .addConditionalEdges('observe', (state) => {
      if (state.iteration >= maxIterations) {
        return END;
      }
      return 'plan';
    });

  return graph.compile();
}

function buildToolMessage(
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