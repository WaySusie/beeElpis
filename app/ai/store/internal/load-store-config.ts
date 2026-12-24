import path from 'path';
import { ConfigService } from '../../../config/config.service';

const DEFAULT_TRACE_ROOT = '.elpis/trace';
const DEFAULT_VECTOR_ROOT = '.elpis/vector';

export function resolveTraceStorePath(configService: ConfigService): string {
  const ai = configService.get('ai');
  const configured = ai?.store?.trace;
  const rel =
    typeof configured === 'string' && configured.trim()
      ? configured.trim()
      : DEFAULT_TRACE_ROOT;
  return path.resolve(process.cwd(), rel);
}

export function resolveVectorStorePath(configService: ConfigService): string {
  const ai = configService.get('ai');
  const configured = ai?.store?.vector;
  let rel = DEFAULT_VECTOR_ROOT;

  if (typeof configured === 'string' && configured.trim()) {
    rel = configured.trim();
  } else if (configured && typeof configured === 'object') {
    const pathValue = (configured as { path?: unknown }).path;
    if (typeof pathValue === 'string' && pathValue.trim()) {
      rel = pathValue.trim();
    }
  }

  return path.resolve(process.cwd(), rel);
}