import { ConfigService } from '../../../config/config.service';

const DEFAULT_MAX_ITERATIONS = 5;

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
  return DEFAULT_MAX_ITERATIONS;
}