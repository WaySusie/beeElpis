import path from 'path';
import { ConfigService } from '../../../config/config.service';

const DEFAULT_MEMORY_ROOT = '.elpis/memory';
const DEFAULT_MAX_TURNS = 20;

export function resolveMemoryPath(configService: ConfigService): string {
  const ai = configService.get('ai');
  const memory = ai?.store?.memory;
  let rel = DEFAULT_MEMORY_ROOT;

  if (typeof memory === 'string' && memory.trim()) {
    rel = memory.trim();
  } else if (memory && typeof memory === 'object') {
    const pathValue = (memory as { path?: unknown }).path;
    if (typeof pathValue === 'string' && pathValue.trim()) {
      rel = pathValue.trim();
    }
  }

  return path.resolve(process.cwd(), rel);
}

export function resolveMemoryMaxTurns(configService: ConfigService): number {
  const ai = configService.get('ai');
  const configured = ai?.store?.memory?.maxTurns;
  if (
    typeof configured === 'number'
    && Number.isFinite(configured)
    && configured > 0
  ) {
    return Math.floor(configured);
  }
  return DEFAULT_MAX_TURNS;
}