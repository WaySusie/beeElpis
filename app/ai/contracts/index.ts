export interface LlmToolCall {
  id: string;
  type: 'function';
  function: {
    name: string;
    arguments: string;
  };
}

export interface LlmMessage {
  role: string;
  content?: string | null;
  tool_calls?: LlmToolCall[];
  tool_call_id?: string;
  name?: string;
}

export interface LlmChatOptions {
  model?: string;
  tools?: unknown;
  stream?: boolean;
}

export interface LlmProvider {
  chat(
    messages: LlmMessage[],
    options?: LlmChatOptions,
  ): Promise<string> | AsyncIterable<string>;
  completeAssistant?(
    messages: LlmMessage[],
    options?: LlmChatOptions,
  ): Promise<LlmMessage>;
}

export interface EmbeddingProvider {
  embed(texts: string[]): Promise<number[][]>;
}

export type PlanAction = 'final' | 'skill' | 'tool';

export type StepType =
  | 'plan'
  | 'skill'
  | 'tool'
  | 'observe'
  | 'final'
  | 'guardrail';

export interface Step {
  type: StepType;
  iteration: number;
  timestamp: string;
  action?: PlanAction;
  name?: string;
  source?: 'builtin' | 'mcp';
  input?: unknown;
  output?: unknown;
  error?: {
    type: string;
    message: string;
  };
  message?: LlmMessage;
}

export interface PlanResult {
  action: PlanAction;
  /** LLM 原始 assistant 消息，供 Orchestrator push 到 messages */
  response: LlmMessage;
  toolCallId?: string;
  name?: string;
  input?: unknown;
  output?: string;
}

export interface RunResult {
  runId: string;
  output: string;
  steps: Step[];
  threadId: string;
}

export type RunStreamEvent =
  | { type: 'delta'; delta: string }
  | { type: 'step'; step: Step }
  | {
      type: 'done';
      runId: string;
      output: string;
      steps: Step[];
      threadId: string;
    };