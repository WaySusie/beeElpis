import { Annotation } from '@langchain/langgraph';
import type { LlmMessage, PlanResult } from '../../contracts';
import type { ExecutorOutcome } from '../../runtime/executor.service';

export const AgentGraphState = Annotation.Root({
  messages: Annotation<LlmMessage[]>({
    reducer: (left, right) => [...left, ...(right ?? [])],
    default: () => [],
  }),
  iteration: Annotation<number>({
    reducer: (_left, right) => right,
    default: () => 0,
  }),
  plan: Annotation<PlanResult | null>({
    reducer: (_left, right) => right ?? null,
    default: () => null,
  }),
  outcome: Annotation<ExecutorOutcome | null>({
    reducer: (_left, right) => right ?? null,
    default: () => null,
  }),
  output: Annotation<string>({
    reducer: (_left, right) => right ?? '',
    default: () => '',
  }),
  finished: Annotation<boolean>({
    reducer: (_left, right) => Boolean(right),
    default: () => false,
  }),
});

export type AgentGraphStateType = typeof AgentGraphState.State;