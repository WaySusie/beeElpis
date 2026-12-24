import type { ConfigService } from '../../config/config.service';

export const MAX_ITERATIONS = 5;

export type {
  PlanAction,
  PlanResult,
  RunResult,
  RunStreamEvent,
  Step,
  StepType,
  LlmMessage,
} from '../contracts';

export function resolveMaxIterations(configService: ConfigService): number {
  const ai = configService.get('ai');
  const configured = ai?.runtime?.maxIterations;
  if (
    typeof configured === 'number'
    && Number.isFinite(configured)
    && configured > 0
  ) {
    return Math.floor(configured);
  }
  return MAX_ITERATIONS;
}